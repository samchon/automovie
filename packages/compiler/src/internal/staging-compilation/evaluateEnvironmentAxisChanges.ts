import { AutoMovieGeometryEnvironment, AutoMovieGeometryMath, AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingFindingKind,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieEnvironmentCollisionWorld,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieInstantReference,
  IAutoMoviePartSpace,
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingChangeSet,
  IAutoMovieStagingInterval,
  IAutoMovieStagingNumber,
  IAutoMovieVector3,
  IAutoMovieWorkObserver,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsMotionBounding,
  AutoMovieKinematicsMotionPlaying,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import { samePlainValue } from "../records/inputs/samePlainValue";
import { toRelativePartFinding } from "../session/part-model/toRelativePartFinding";
import { checkRouteSpan } from "./checkRouteSpan";

const compareText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Evaluate D2 (#8788) staged environment axis changes (`type: "set"`) over one played staging.
 *
 * Performs zero environment lookups or layout compilations when the staging declares no
 * `set` changes and continues no environment states. Otherwise compiles each distinct
 * `(occurrence, choices)` combination at most once (`<= k + 1` layouts for `k` changes,
 * `0` on repeated combinations, `0` during sampling), propagates environment compile faults,
 * checks same-instant conflicts, unknown/ambiguous subpaths, support loss with real replacement
 * checks, pieces starting beside ended matter, and route interruption across transitions.
 */
export function evaluateEnvironmentAxisChanges(
  props: evaluateEnvironmentAxisChanges.IProps,
  work?: IAutoMovieWorkObserver,
): evaluateEnvironmentAxisChanges.IResult {
  const { staging, motion, continues, readEnvironment, compileEnvironment } = props;
  const { schedule, staging: selected } = props.timed;
  const setEntries = selected.statements.flatMap(({ statement, address, from, cuts }, index) => {
    if (statement.type !== "set") return [];
    const second = schedule.seconds[from]!;
    if (second < motion.interval.start || second > motion.interval.end ||
        cuts.some((cut) => schedule.seconds[cut]! <= second)) return [];
    const at = AutoMovieKinematicsFindingPlacing.locateStatement(staging.statements, address);
    return [{ index, change: statement, at, second }];
  });
  const inheritedStates = continues?.environmentStates;
  if (setEntries.length === 0 && (!inheritedStates || Object.keys(inheritedStates).length === 0)) {
    return {
      states: undefined,
      endStates: undefined,
      findings: [],
      layouts: new Map(),
      layoutCompiles: 0,
      sample: () => undefined,
    };
  }

  const findings: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const timeTol: number = Math.max(staging.tolerance.time, 1e-9);
  const startSecond: number = motion.interval.start;
  const endSecond: number = motion.interval.end;

  // Map staging environment bodies (by body id) to their environment declarations.
  const envBodies = new Map<
    string,
    {
      readonly bodyId: string;
      readonly decl: IAutoMovieEnvironmentDeclaration;
    }
  >();
  for (const body of staging.bodies) {
    if (body.rig.type === "reference" && body.rig.target === "environment") {
      const decl = readEnvironment(body.rig.id, body.rig.scope);
      if (decl) envBodies.set(body.id, { bodyId: body.id, decl });
    }
  }

  interface IOccurrenceMeta {
    readonly occKey: string;
    readonly occurrence: readonly [string, ...string[]];
    readonly bodyId: string;
    readonly decl: IAutoMovieEnvironmentDeclaration;
    readonly subPath: readonly string[];
    readonly targetAxes: IAutoMovieEnvironmentDeclaration["axes"];
    readonly targetChoices: IAutoMovieEnvironmentDeclaration["choices"];
  }

  type OccurrenceLookup =
    | { readonly status: "ok"; readonly meta: IOccurrenceMeta }
    | { readonly status: "error"; readonly kind: "reference" | "ambiguous"; readonly reason: string; readonly fix: string };

  const resolveOccurrence = (occurrence: readonly [string, ...string[]]): OccurrenceLookup => {
    const rootId: string = occurrence[0];
    let matched = envBodies.get(rootId);
    if (!matched) {
      const byDecl: { readonly bodyId: string; readonly decl: IAutoMovieEnvironmentDeclaration }[] = [];
      for (const entry of envBodies.values()) {
        if (entry.decl.id === rootId) byDecl.push(entry);
      }
      if (byDecl.length > 1) {
        return {
          status: "error",
          kind: "ambiguous",
          reason: `Occurrence root "${rootId}" matches ${byDecl.length} environment bodies (${byDecl.map((b) => b.bodyId).join(", ")}).`,
          fix: "Address each occurrence by its unique staging body id.",
        };
      }
      matched = byDecl[0];
    }
    if (!matched) {
      return {
        status: "error",
        kind: "reference",
        reason: `Environment occurrence ${JSON.stringify(occurrence)} is not present in staging "${staging.id}".`,
        fix: "Name an environment body occurrence declared in this staging.",
      };
    }
    const subPath = occurrence.slice(1);
    const canonical: readonly [string, ...string[]] = [matched.bodyId, ...subPath];
    const occKey: string = JSON.stringify(canonical);
    if (subPath.length === 0) {
      return {
        status: "ok",
        meta: {
          occKey,
          occurrence: canonical,
          bodyId: matched.bodyId,
          decl: matched.decl,
          subPath,
          targetAxes: matched.decl.axes,
          targetChoices: matched.decl.choices,
        },
      };
    }
    const subLookup = resolveSubPathLayout(matched.decl.space, subPath);
    if (subLookup.status === "error") {
      return subLookup;
    }
    return {
      status: "ok",
      meta: {
        occKey,
        occurrence: canonical,
        bodyId: matched.bodyId,
        decl: matched.decl,
        subPath,
        targetAxes: subLookup.layout.axes,
        targetChoices: subLookup.layout.choices,
      },
    };
  };

  // Build initial choice maps per tracked occurrence.
  const initialChoices = new Map<string, Record<string, string>>();
  const occurrenceMeta = new Map<string, IOccurrenceMeta>();

  const ensureOccurrence = (meta: IOccurrenceMeta): Record<string, string> => {
    const existing = initialChoices.get(meta.occKey);
    if (existing) return existing;
    occurrenceMeta.set(meta.occKey, meta);
    const base: Record<string, string> = { ...meta.targetChoices };
    const axes = meta.targetAxes ?? {};
    const carried = inheritedStates?.[meta.occKey];
    if (carried) {
      for (const [name, value] of Object.entries(carried)) {
        if (Object.hasOwn(axes, name) && axes[name]!.includes(value)) {
          Object.defineProperty(base, name, { value, enumerable: true, writable: true, configurable: true });
        } else if (!Object.hasOwn(base, name) || base[name] !== value || Object.hasOwn(axes, name)) {
          findings.push(axisFinding(
            staging.id, "reference", ["bodies", staging.bodies.findIndex((body) => body.id === meta.bodyId), "rig"],
            value, `The carried state "${value}" is unavailable for axis "${name}" of ${meta.occKey}.`,
            "Restore the option or continue from a state supported by this layout.",
          ));
        }
      }
    }
    initialChoices.set(meta.occKey, base);
    return base;
  };

  if (inheritedStates) {
    for (const occKey of Object.keys(inheritedStates)) {
      try {
        const parsed: unknown = JSON.parse(occKey);
        if (!Array.isArray(parsed) || parsed.length === 0) continue;
        const segments: string[] = [];
        let valid: boolean = true;
        for (const s of parsed) {
          if (typeof s !== "string") {
            valid = false;
            break;
          }
          segments.push(s);
        }
        if (!valid || segments.length === 0) continue;
        const occ: readonly [string, ...string[]] = [segments[0]!, ...segments.slice(1)];
        const looked = resolveOccurrence(occ);
        if (looked.status === "ok") ensureOccurrence(looked.meta);
      } catch {
        // Ignore malformed external keys.
      }
    }
  }

  // Build instant & solved event lookups from played motion.
  const addressKey = (path: readonly string[]): string => path.join("/");
  const instantSeconds = new Map<string, number>();
  for (const inst of motion.instants) {
    if (inst.second === null) continue;
    const full = addressKey(inst.statement.path);
    if (!instantSeconds.has(full)) instantSeconds.set(full, inst.second);
    const leaf = inst.statement.path[inst.statement.path.length - 1];
    if (leaf !== undefined && !instantSeconds.has(leaf)) instantSeconds.set(leaf, inst.second);
  }
  const edgeSeconds = new Map<string, number>();
  for (const ev of motion.events) {
    const full = addressKey(ev.statement.path);
    const leaf = ev.statement.path[ev.statement.path.length - 1];
    if (ev.kind === "begin" || ev.kind === "end") {
      if (!edgeSeconds.has(`${ev.kind}\0${full}`)) edgeSeconds.set(`${ev.kind}\0${full}`, ev.second);
      if (leaf !== undefined && !edgeSeconds.has(`${ev.kind}\0${leaf}`))
        edgeSeconds.set(`${ev.kind}\0${leaf}`, ev.second);
    } else if (ev.kind === "instant") {
      if (!instantSeconds.has(full)) instantSeconds.set(full, ev.second);
      if (leaf !== undefined && !instantSeconds.has(leaf)) instantSeconds.set(leaf, ev.second);
    }
  }

  const numericValue = (n: IAutoMovieStagingNumber | undefined): number | null => {
    if (n === undefined) return 0;
    return typeof n === "number" && Number.isFinite(n) ? n : null;
  };

  const resolveInstant = (ref: IAutoMovieInstantReference): number | null => {
    switch (ref.type) {
      case "instant": {
        const base = instantSeconds.get(ref.id);
        const off = numericValue(ref.offset);
        return base === undefined || off === null ? null : base + off;
      }
      case "edge": {
        const base = edgeSeconds.get(`${ref.side}\0${ref.statement}`);
        const off = numericValue(ref.offset);
        return base === undefined || off === null ? null : base + off;
      }
      case "between": {
        const from = resolveInstant(ref.from);
        const to = resolveInstant(ref.to);
        const share = numericValue(ref.share);
        const ofVal = ref.of === undefined ? 1 : numericValue(ref.of);
        if (from === null || to === null || share === null || ofVal === null || ofVal <= 0) return null;
        return from + (to - from) * (share / ofVal);
      }
    }
  };

  const intervalBounds = (interval: IAutoMovieStagingInterval): { readonly start: number; readonly end: number } => {
    const s = resolveInstant(interval.from) ?? startSecond;
    const e = interval.to === null ? endSecond : (resolveInstant(interval.to) ?? endSecond);
    return { start: s, end: e };
  };

  // Validate and resolve each `set` change.
  interface IResolvedSet {
    readonly index: number;
    readonly change: Pick<IAutoMovieStagingChangeSet, "id" | "occurrence" | "axis" | "to">;
    readonly at: readonly (string | number)[];
    readonly occKey: string;
    readonly second: number;
  }
  const resolvedSets: IResolvedSet[] = [];
  for (const { index, change, at, second } of setEntries) {
    const looked = resolveOccurrence(change.occurrence);
    if (looked.status === "error") {
      findings.push(
        axisFinding(
          staging.id,
          looked.kind,
          [...at, "occurrence"],
          change.id,
          looked.reason,
          looked.fix,
        ),
      );
      continue;
    }
    const meta = looked.meta;
    ensureOccurrence(meta);
    const axes = meta.targetAxes ?? {};
    {
      const allowed = Object.hasOwn(axes, change.axis) ? axes[change.axis] : undefined;
      if (allowed === undefined) {
        findings.push(
          axisFinding(
            staging.id,
            "reference",
            [...at, "axis"],
            change.axis,
            `Environment occurrence ${JSON.stringify(change.occurrence)} declares no axis "${change.axis}".`,
            `Choose one of: ${Object.keys(axes).join(", ") || "(none)"}.`,
          ),
        );
        continue;
      }
      if (!allowed.includes(change.to)) {
        findings.push(
          axisFinding(
            staging.id,
            "reference",
            [...at, "to"],
            change.to,
            `Axis "${change.axis}" of ${JSON.stringify(change.occurrence)} admits [${allowed.join(", ")}], not "${change.to}".`,
            `Set axis "${change.axis}" to one of its declared states.`,
          ),
        );
        continue;
      }
    }
    if (!Number.isFinite(second)) {
      findings.push(
        axisFinding(
          staging.id,
          "reference",
          [...at, "at"],
          change.id,
          `State change "${change.id}" references an unresolved instant.`,
          "Reference a declared instant or statement edge.",
        ),
      );
      continue;
    }
    resolvedSets.push({ index, change, at, occKey: meta.occKey, second });
  }

  // Sort by solved second, preserving declaration order on ties.
  resolvedSets.sort((a, b) => a.second - b.second || a.index - b.index);

  const cloneStateMap = (
    src: ReadonlyMap<string, Readonly<Record<string, string>>>,
  ): Readonly<Record<string, Readonly<Record<string, string>>>> => {
    const out: Record<string, Readonly<Record<string, string>>> = {};
    for (const key of [...src.keys()].sort(compareText)) {
      const choices = src.get(key)!;
      // Axis names are literal keys, including the inherited __proto__ setter.
      out[key] = Object.fromEntries(Object.keys(choices).sort(compareText).map((axis) => [axis, choices[axis]!]));
    }
    return out;
  };

  const current = new Map<string, Record<string, string>>();
  for (const [k, v] of initialChoices) current.set(k, { ...v });

  const timeline: IAutoMovieStagedMotion.IEnvironmentState[] = [
    { from: startSecond, choices: cloneStateMap(current) },
  ];

  interface ITransition {
    readonly second: number;
    readonly before: Readonly<Record<string, Readonly<Record<string, string>>>>;
    readonly after: Readonly<Record<string, Readonly<Record<string, string>>>>;
    readonly touchedOccurrences: readonly string[];
  }
  const transitions: ITransition[] = [];

  let cursor: number = 0;
  while (cursor < resolvedSets.length) {
    const t: number = resolvedSets[cursor]!.second;
    const batch: IResolvedSet[] = [resolvedSets[cursor]!];
    ++cursor;
    while (cursor < resolvedSets.length && resolvedSets[cursor]!.second === t) {
      batch.push(resolvedSets[cursor]!);
      ++cursor;
    }

    const beforeSnapshot = cloneStateMap(current);
    const seenAxis = new Map<string, IResolvedSet>();
    const touched = new Set<string>();

    for (const item of batch) {
      const axisKey: string = `${item.occKey}\0${item.change.axis}`;
      const earlier = seenAxis.get(axisKey);
      if (earlier !== undefined) {
        findings.push(
          { ...axisFinding(
            staging.id,
            "conflict",
            item.at,
            item.change.id,
            `Conflicting environment state changes "${earlier.change.id}" and "${item.change.id}" both set axis "${item.change.axis}" of ${JSON.stringify(item.change.occurrence)} at ${t} s; "${earlier.change.id}" holds.`,
            "Remove or separate one of the conflicting state changes.",
          ), causes: [axisFinding(
            staging.id, "conflict", earlier.at, earlier.change.id,
            `The first change to "${item.change.axis}" at ${t} s was declared here.`,
            "Separate the changes in time.",
          )] },
        );
        continue;
      }
      seenAxis.set(axisKey, item);
      const bucket = current.get(item.occKey);
      if (bucket) {
        Object.defineProperty(bucket, item.change.axis, {
          value: item.change.to, enumerable: true, writable: true, configurable: true,
        });
        touched.add(item.occKey);
      }
    }

    const afterSnapshot = cloneStateMap(current);
    if (t === startSecond) {
      timeline[0] = { from: startSecond, choices: afterSnapshot };
    } else {
      timeline.push({ from: t, choices: afterSnapshot });
    }
    transitions.push({
      second: t,
      before: beforeSnapshot,
      after: afterSnapshot,
      touchedOccurrences: [...touched],
    });
  }

  // Compile each unique (bodyId, combined choices across root + nested subPaths) AT MOST ONCE
  // (`<= k + 1` layouts, 0 on repeated combinations, 0 during sampling) and propagate any compile faults!
  const layoutCache = new Map<string, IAutoMovieCompiledEnvironment>();
  const compiledFaultKeys = new Set<string>();
  let layoutCompiles: number = 0;

  const collectChoices = (
    snapshotChoices: Readonly<Record<string, Readonly<Record<string, string>>>>,
  ): ReadonlyMap<string, readonly { readonly meta: IOccurrenceMeta; readonly choices: Readonly<Record<string, string>> }[]> => {
    const grouped = new Map<string, { readonly meta: IOccurrenceMeta; readonly choices: Readonly<Record<string, string>> }[]>();
    for (const occKey of Object.keys(snapshotChoices).sort(compareText)) {
      const meta = occurrenceMeta.get(occKey);
      if (!meta) continue;
      let list = grouped.get(meta.bodyId);
      if (!list) grouped.set(meta.bodyId, (list = []));
      list.push({ meta, choices: snapshotChoices[occKey]! });
    }
    return grouped;
  };

  const bySnapshot = new WeakMap<object, ReturnType<typeof collectChoices>>();
  const groupChoicesByBody = (choices: IAutoMovieStagedMotion.IEnvironmentState["choices"]) => {
    const prior = bySnapshot.get(choices);
    if (prior) return prior;
    const grouped = collectChoices(choices);
    bySnapshot.set(choices, grouped);
    return grouped;
  };

  const bodyStateKey = (
    bodyId: string,
    entries: readonly { readonly meta: IOccurrenceMeta; readonly choices: Readonly<Record<string, string>> }[],
  ): string => `${bodyId}\0${JSON.stringify(entries.map((e) => [e.meta.occKey, e.choices]))}`;

  const compileBodySnapshot = (
    bodyId: string,
    entries: readonly { readonly meta: IOccurrenceMeta; readonly choices: Readonly<Record<string, string>> }[],
  ): IAutoMovieCompiledEnvironment | null => {
    const cacheKey: string = bodyStateKey(bodyId, entries);
    const hit = layoutCache.get(cacheKey);
    if (hit !== undefined) return hit;
    if (compiledFaultKeys.has(cacheKey)) return null;
    const baseDecl = envBodies.get(bodyId)?.decl;
    if (!baseDecl) return null;
    let decl: IAutoMovieEnvironmentDeclaration = baseDecl;
    for (const { meta, choices } of entries)
      decl = AutoMovieGeometryEnvironment.applyChoices(decl, meta.subPath, choices);
    const result = compileEnvironment(decl);
    ++layoutCompiles;
    if (result.value === null) compiledFaultKeys.add(cacheKey);
    const issues = result.success ? result.warnings ?? [] : [...result.errors, ...(result.warnings ?? [])];
    if (issues.length) {
      const index = staging.bodies.findIndex((body) => body.id === bodyId);
      const state = JSON.stringify(entries.map((entry) => entry.choices));
      for (const issue of issues) {
        findings.push({
          ...axisFinding(
            staging.id, "conflict", [], bodyId,
            `Environment "${decl.id}" in state ${state}: ${issue.reason}`, issue.fix,
          ),
          via: [{ segments: ["bodies", index, "rig"] }],
          severity: issue.severity,
          causes: [toRelativePartFinding(issue)],
        });
      }
    }
    if (result.value !== null) layoutCache.set(cacheKey, result.value);
    return result.value;
  };

  for (const snap of timeline) {
    const grouped = groupChoicesByBody(snap.choices);
    for (const [bodyId, entries] of grouped) {
      compileBodySnapshot(bodyId, entries);
    }
  }

  // Body lookup for existence & replacement support validation.
  const bodyById = new Map<string, IAutoMovieStaging["bodies"][number]>();
  for (const b of staging.bodies) bodyById.set(b.id, b);

  const bodyExistsAt = (body: IAutoMovieStaging["bodies"][number], second: number): boolean => {
    if (!body.exists) return true;
    const { start, end } = intervalBounds(body.exists);
    return second >= start && second < end;
  };

  const relations = selected.statements.flatMap(({ statement, address, from, to, cuts }) => {
    if (statement.type !== "relation") return [];
    const start = schedule.seconds[from]!;
    let end = schedule.seconds[to]!;
    for (const cut of cuts) end = Math.min(end, schedule.seconds[cut]!);
    if (end <= start) return [];
    const operand = (side: "a" | "b") => {
      let frame = statement[side];
      const path: string[] = [side];
      while (frame.type === "offset") {
        frame = frame.from;
        path.push("from");
      }
      return { frame, path };
    };
    return [{ statement, address, start, end, a: operand("a"), b: operand("b") }];
  });
  const bodyHasReplacementSupportAt = (
    bodyId: string,
    second: number,
    envBodyId: string,
    changedFrames: ReadonlySet<string>,
  ): boolean => {
    for (const { statement: stmt, start, end, a, b } of relations) {
      const isA: boolean = a.frame.type === "body" && a.frame.body === bodyId;
      const isB: boolean = b.frame.type === "body" && b.frame.body === bodyId;
      if (!isA && !isB) continue;
      // Relation must begin at the transition instant (within time tolerance).
      if (Math.abs(start - second) > timeTol || end <= second + timeTol) continue;
      // Relation must actually constrain vertical support (`y` absent means held at 0; `open` means unconstrained).
      if (stmt.hold?.y?.type === "open") continue;
      const other = isA ? b.frame : a.frame;
      if (other.type === "world") return true;
      if (other.type === "body") {
        if (other.body === bodyId) continue;
        const otherBody = bodyById.get(other.body);
        if (!otherBody || !bodyExistsAt(otherBody, second)) continue;
        if (other.body === envBodyId && other.frame !== undefined && changedFrames.has(other.frame)) continue;
        return true;
      }
    }
    return false;
  };

  const bodyStartAt = (
    body: IAutoMovieStaging["bodies"][number],
  ): {
    readonly position: IAutoMovieVector3;
    readonly second: number;
    readonly supportBody?: string;
    readonly supportFrame?: string;
  } | null => {
    if (!body.start) return null;
    const startSec: number = body.exists ? intervalBounds(body.exists).start : startSecond;
    if (body.start.in.type === "world") {
      return { position: body.start.place.position, second: startSec };
    }
    if (body.start.in.type === "body") {
      return {
        position: body.start.place.position,
        second: startSec,
        supportBody: body.start.in.body,
        supportFrame: body.start.in.frame,
      };
    }
    return null;
  };

  const motionBodyIndex = new Map<string, number>();
  for (let i: number = 0; i < motion.bodies.length; ++i) {
    motionBodyIndex.set(motion.bodies[i]!.id, i);
  }
  const readersByBody = new Map<
    number,
    ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"]
  >();
  const getMotionReader = (
    bodyIndex: number,
  ): ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"] => {
    const cached = readersByBody.get(bodyIndex);
    if (cached !== undefined) return cached;
    // Preparation consumes the selection immediately. The reader keeps its own body mask.
    work?.debit("operations");
    work?.debit("traversed", Int32Array.BYTES_PER_ELEMENT);
    const release = work?.reserve(Int32Array.BYTES_PER_ELEMENT);
    let prepared: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>;
    try {
      prepared = AutoMovieKinematicsMotionPlaying.prepare({
        motion,
        bodies: new Int32Array([bodyIndex]),
      });
    } finally {
      release?.();
    }
    if (!prepared.success) {
      for (const err of prepared.errors) {
        findings.push(
          axisFinding(
            staging.id,
            err.kind,
            ["bodies"],
            motion.bodies[bodyIndex]?.id ?? String(bodyIndex),
            err.reason,
            err.fix,
          ),
        );
      }
    }
    readersByBody.set(bodyIndex, prepared.value);
    return prepared.value;
  };

  /** Reuse each solved reader and each collision publication for this motion. */
  const solids = new Map<IAutoMovieCompiledEnvironment, Map<string, IAutoMovieEnvironmentCollisionShape[]>>();
  const shapes = (layout: IAutoMovieCompiledEnvironment, id: string) => {
    let grouped = solids.get(layout);
    if (!grouped) {
      grouped = new Map();
      solids.set(layout, grouped);
      const world = props.collisionWorld(layout);
      if (world) for (const list of [world.anchored, world.movable]) {
        for (const shape of list) {
          const bucket = grouped.get(shape.entryId);
          if (bucket) bucket.push(shape);
          else grouped.set(shape.entryId, [shape]);
        }
      }
    }
    return grouped.get(id) ?? [];
  };
  // Successive switches on a route compare against its first layout.
  // Keep at most one index, even when many different routes are active.
  let indexed: IAutoMovieCompiledEnvironment | undefined;
  const prior = new Map<string, IAutoMovieCompiledEnvironment["placements"][number]>();
  const compareLayouts = (before: IAutoMovieCompiledEnvironment, after: IAutoMovieCompiledEnvironment) => {
    if (indexed !== before) {
      prior.clear();
      work?.debit("operations", before.placements.length);
      for (const placement of before.placements) prior.set(placement.id, placement);
      indexed = before;
    }
    work?.debit("operations", after.placements.length);
    return after.placements.filter((placement) => {
      const original = prior.get(placement.id);
      if (!original || !samePlainValue(original.frame, placement.frame) ||
          !samePlainValue(original.bounds, placement.bounds)) return true;
      const was = shapes(before, placement.id);
      const now = shapes(after, placement.id);
      return was.length !== now.length || now.some((shape, i) =>
        !samePlainValue(shape.frame, was[i]!.frame) || !samePlainValue(shape.geometry, was[i]!.geometry));
    });
  };
  // Support asks in reverse and a route keeps its own starting layout.
  // Share only a reached ordered pair, in destination placement order.
  // Group by origin so its whole row can leave at the last possible use.
  const differences = new Map<IAutoMovieCompiledEnvironment, Map<IAutoMovieCompiledEnvironment, ReturnType<typeof compareLayouts>>>();
  const changed = (before: IAutoMovieCompiledEnvironment, after: IAutoMovieCompiledEnvironment) => {
    work?.debit("dependencies");
    if (before === after) return [];
    let row = differences.get(before);
    if (!row) differences.set(before, (row = new Map()));
    const prior = row.get(after);
    if (prior) return prior;
    const result = compareLayouts(before, after);
    row.set(after, result);
    return result;
  };
  const poseAt = (id: string, second: number, side: AutoMovieCompilerSide) => {
    const index = motionBodyIndex.get(id);
    if (index === undefined) return undefined;
    const sample = getMotionReader(index).read({ second, side }).bodies[index];
    if (sample?.type !== "present" || sample.frames.length < 7) return undefined;
    const f = sample.frames;
    return {
      position: { x: f[0]!, y: f[1]!, z: f[2]! },
      rotation: { x: f[3]!, y: f[4]!, z: f[5]!, w: f[6]! },
    };
  };
  const localFramesAt = (id: string, second: number) => {
    const before = poseAt(id, second, "left");
    const after = poseAt(id, second, "right");
    return {
      left: before && AutoMovieGeometryRigidTransform.prepareLocalPoint(before),
      right: after && AutoMovieGeometryRigidTransform.prepareLocalPoint(after),
    };
  };
  const rests = (layout: IAutoMovieCompiledEnvironment, point: IAutoMovieVector3,
    placement: IAutoMovieCompiledEnvironment["placements"][number]) => {
    const tolerance = staging.tolerance.distance;
    const parts = shapes(layout, placement.id);
    if (!parts.length) return placement.bounds !== null && restsOnBounds(point, placement.bounds, tolerance);
    return parts.some(({ frame, geometry, bounds }) => {
      if (geometry.kind !== "box") return restsOnBounds(point, bounds, tolerance);
      const local = AutoMovieGeometryRigidTransform.prepareLocalPoint(frame)(point);
      const half = geometry.halfExtents;
      return Math.abs(local.x) <= half.x + tolerance && Math.abs(local.z) <= half.z + tolerance &&
        Math.abs(local.y - half.y) <= tolerance;
    });
  };

  // Use the same anchors as readEnvironmentRig. A built entry can publish a
  // site at its own path while all its solids belong to deeper placements.
  const frames = new Map<IAutoMovieCompiledEnvironment, Map<string, IAutoMovieEnvironmentAnchor>>();
  const anchors = (layout: IAutoMovieCompiledEnvironment) => {
    let names = frames.get(layout);
    if (names) return names;
    const sites = props.anchors(layout);
    if (sites === null) return undefined;
    names = new Map();
    for (const site of sites) {
      const name = site.path.map((part) => part.replaceAll("%", "%25").replaceAll("/", "%2F")).join("/");
      names.set(name, site);
    }
    frames.set(layout, names);
    return names;
  };

  // A relation may begin after the cut that removed its frame. Check each
  // intersecting right-hand state once, even when the first cut is at zero.
  // The rig also contains links and ground patches, which are not anchors.
  const uses = new Map<string, {
    readonly relation: typeof relations[number];
    readonly path: string[];
    readonly name: string;
    readonly site: string;
    missing: boolean;
  }[]>();
  const rigNames = new Map<string, Map<string, string>>();
  for (const relation of relations) {
    for (const { frame, path } of [relation.a, relation.b]) {
      if (frame.type !== "body" || frame.frame === undefined || !envBodies.has(frame.body)) continue;
      let names = rigNames.get(frame.body);
      if (!names) {
        const rig = selected.bodies.find((body) => body.id === frame.body)?.rig.rig;
        if (!rig) continue;
        const links = new Set(rig.links.map(({ id }) => id));
        names = new Map();
        for (const { id, surface } of rig.sites ?? []) {
          if (surface.type !== "point") continue;
          const raw = id.endsWith("#contact") ? id.slice(0, -8) : id;
          names.set(id, links.has(raw) ? raw : id);
        }
        rigNames.set(frame.body, names);
      }
      const site = names.get(frame.frame);
      if (site === undefined) continue;
      let row = uses.get(frame.body);
      if (!row) uses.set(frame.body, (row = []));
      row.push({ relation, path, name: frame.frame, site, missing: false });
    }
  }
  for (let i = 0; i < timeline.length && uses.size > 0; ++i) {
    const state = timeline[i]!;
    const until = timeline[i + 1]?.from ?? endSecond;
    for (const [bodyId, entries] of groupChoicesByBody(state.choices)) {
      const row = uses.get(bodyId);
      if (!row) continue;
      const layout = layoutCache.get(bodyStateKey(bodyId, entries));
      if (!layout) continue;
      for (const use of row) {
        const { statement, address, start, end } = use.relation;
        if (start >= until || end <= state.from) continue;
        const names = anchors(layout);
        if (!names) continue;
        if (names.has(use.site)) {
          use.missing = false;
          continue;
        }
        if (use.missing) continue;
        use.missing = true;
        const at = AutoMovieKinematicsFindingPlacing.locateStatement(staging.statements, address);
        findings.push(axisFinding(
          staging.id, "reference", [...at, ...use.path, "frame"], use.name,
          `Relation "${statement.id}" refers to frame "${use.name}" absent from "${bodyId}" at ${Math.max(start, state.from)} s.`,
          "End the relation at the change or name a frame in the new layout.",
        ));
      }
    }
  }

  // Check support loss and piece-starting-beside-ended-matter across each transition.
  for (const tr of transitions) {
    const beforeGrouped = groupChoicesByBody(tr.before);
    const afterGrouped = groupChoicesByBody(tr.after);
    const touchedBodies = new Set<string>();
    for (const occKey of tr.touchedOccurrences) {
      const meta = occurrenceMeta.get(occKey);
      if (meta) touchedBodies.add(meta.bodyId);
    }

    for (const bodyId of touchedBodies) {
      const beforeEntries = beforeGrouped.get(bodyId);
      const afterEntries = afterGrouped.get(bodyId);
      if (!beforeEntries || !afterEntries) continue;
      const prevLayout = layoutCache.get(bodyStateKey(bodyId, beforeEntries));
      const nextLayout = layoutCache.get(bodyStateKey(bodyId, afterEntries));
      if (!prevLayout || !nextLayout) continue;

      const removed = changed(nextLayout, prevLayout);
      const changedFrames = new Set<string>();
      if (removed.length === 0) continue;
      for (const { relation, name, site } of uses.get(bodyId) ?? []) {
        if (Math.abs(relation.start - tr.second) > timeTol || relation.end <= tr.second) continue;
        const prior = anchors(prevLayout)?.get(site);
        const active = anchors(nextLayout)?.get(site);
        if (!active || (prior && !samePlainValue(prior.frame, active.frame))) changedFrames.add(name);
      }

      // All bodies at this cut share the same pair of environment frames.
      let parent: ReturnType<typeof localFramesAt> | undefined;
      for (let bIdx: number = 0; bIdx < staging.bodies.length; ++bIdx) {
        const body = staging.bodies[bIdx]!;
        if (body.fixed) continue;
        const startInfo = bodyStartAt(body);
        const spansCut = bodyExistsAt(body, tr.second) && (!startInfo || startInfo.second < tr.second);
        const before = spansCut && poseAt(body.id, tr.second, "left");
        const after = before && poseAt(body.id, tr.second, "right");
        const needsSupport = before && after &&
          !bodyHasReplacementSupportAt(body.id, tr.second, bodyId, changedFrames);
        if (needsSupport) parent ??= localFramesAt(bodyId, tr.second);
        if (needsSupport && parent?.left && parent.right) {
          const left = parent.left(before.position);
          const right = parent.right(after.position);
          const lostSupport = removed.find((item) => rests(prevLayout, left, item));
          if (lostSupport && !nextLayout.placements.some((item) => rests(nextLayout, right, item))) {
            findings.push(
              axisFinding(
                staging.id,
                "missed",
                ["bodies", bIdx],
                body.id,
                `Body "${body.id}" loses support "${lostSupport.path.join("/")}" at ${tr.second} s with no replacement support.`,
                "Provide another surviving support statement at that instant or keep the supporting placement active.",
              ),
            );
          }
        }

        // 2. Piece beginning at `tr.second` beside matter that ended (reports exact distance, e.g. 0.3 m).
        if (startInfo?.second === tr.second) {
          let nearest: {
            readonly placement: IAutoMovieCompiledEnvironment["placements"][number];
            readonly distance: number;
          } | null = null;
          for (const rem of removed) {
            if (!rem.bounds) continue;
            const d: number = pointToBoundsDistance(startInfo.position, rem.bounds);
            if (d <= 1.0 && (nearest === null || d < nearest.distance)) {
              nearest = { placement: rem, distance: d };
            }
          }
          if (nearest !== null) {
            const rounded: number = AutoMovieGeometryMath.roundToThousandths(nearest.distance);
            findings.push(
              axisFinding(
                staging.id,
                "conflict",
                ["bodies", bIdx],
                body.id,
                `Body "${body.id}" begins ${rounded} m beside ended placement "${nearest.placement.path.join("/")}" at ${tr.second} s.`,
                "Clear the ended placement or place the body on an active surface.",
              ),
            );
          }
        }
      }
    }
  }

  // Use the same selected occurrences, solved times and cancellations as the set changes.
  interface IExtractedRoute {
    readonly id: string;
    readonly at?: readonly (string | number)[];
    readonly moverBodyIndex?: number;
    readonly targetBodyIds: readonly string[];
    readonly startSecond: number;
    readonly endSecond: number;
    readonly waypoints?: readonly IAutoMovieVector3[];
  }
  const routeChecks: IExtractedRoute[] = [];
  for (const { statement, address, from, to, cuts } of selected.statements) {
    if (statement.type !== "path") continue;
    const { course } = statement;
    if (course.type === "rate" || course.frame.type !== "body") continue;
    const moverBodyIndex = motionBodyIndex.get(course.frame.body);
    if (moverBodyIndex === undefined) continue;
    const start = Math.max(startSecond, schedule.seconds[from]!);
    let end = Math.min(endSecond, schedule.seconds[to]!);
    for (const cut of cuts) end = Math.min(end, schedule.seconds[cut]!);
    if (end <= start) continue;
    const onto = course.type === "route" ? course.onto?.filter((id) => envBodies.has(id)) : undefined;
    const frame = course.type === "surface" ? undefined : course.in;
    routeChecks.push({
      id: statement.id,
      at: AutoMovieKinematicsFindingPlacing.locateStatement(staging.statements, address),
      moverBodyIndex,
      targetBodyIds: onto?.length ? onto : frame?.type === "body" && envBodies.has(frame.body)
        ? [frame.body] : [...envBodies.keys()],
      startSecond: start,
      endSecond: end,
    });
  }
  for (const extra of props.routes ?? []) {
    const meta = occurrenceMeta.get(extra.occKey);
    if (!meta) continue;
    routeChecks.push({
      id: extra.id,
      targetBodyIds: [meta.bodyId],
      startSecond: extra.startSecond,
      endSecond: extra.endSecond,
      waypoints: extra.waypoints,
    });
  }

  let bound: ReturnType<typeof AutoMovieKinematicsMotionBounding.prepare> | undefined;
  let selection: Int32Array | undefined;
  let releaseSelection: (() => void) | undefined;
  const prepareSpan = (mover: number, environment: string, start: number, end: number) => {
    const parent = motionBodyIndex.get(environment);
    if (parent === undefined) return undefined;
    const knots = routeKnots(motion, mover, parent, start, end);
    if (!knots) return undefined;
    bound ??= AutoMovieKinematicsMotionBounding.prepare(motion);
    // The synchronous bound consumes the two indices before it returns.
    if (!selection) {
      releaseSelection = work?.reserve(2 * Int32Array.BYTES_PER_ELEMENT);
      selection = new Int32Array(2);
    }
    work?.debit("operations", 2);
    work?.debit("traversed", selection.byteLength);
    selection[0] = mover;
    selection[1] = parent;
    const result = bound({ interval: { start, end }, bodies: selection, links: false });
    const moving = result.value.find((item) => item.body === mover);
    const anchorBound = result.value.find((item) => item.body === parent);
    let left: Map<number, IAutoMovieVector3 | undefined> | undefined;
    let right: Map<number, IAutoMovieVector3 | undefined> | undefined;
    const sample = (second: number, side: AutoMovieCompilerSide) => {
      if (side === "left") left ??= new Map();
      else right ??= new Map();
      const samples = side === "left" ? left! : right!;
      if (samples.has(second)) return samples.get(second);
      const body = poseAt(motion.bodies[mover]!.id, second, side);
      const anchor = poseAt(environment, second, side);
      const point = body && anchor && AutoMovieGeometryRigidTransform.prepareLocalPoint(anchor)(body.position);
      samples.set(second, point);
      return point;
    };
    return (bounds: IAutoMovieWorldBounds, shape?: IAutoMovieEnvironmentCollisionShape) => {
      // The parent can turn. A point of a newly enabled shape can be farther
      // from its origin than any of the original rig's solids.
      const { min, max } = bounds;
      const radius = AutoMovieGeometryMath.hypot(
        Math.max(Math.abs(min.x), Math.abs(max.x)),
        AutoMovieGeometryMath.hypot(Math.max(Math.abs(min.y), Math.abs(max.y)), Math.max(Math.abs(min.z), Math.abs(max.z))),
      );
      if (result.success && moving && anchorBound &&
          motion.bodies[mover]!.exists.some((span) => span.start <= start && end <= span.end) &&
          motion.bodies[parent]!.exists.some((span) => span.start <= start && end <= span.end)) {
        // The world bounds include every link origin. Expand the parent's
        // enclosure by the full turning radius, including roundoff at the
        // scale of both frames. Separation on one axis excludes every knot
        // and every point between, even across a change of orientation.
        for (const axis of ["x", "y", "z"] as const) {
          const gap = Math.max(moving.least[axis] - anchorBound.most[axis],
            anchorBound.least[axis] - moving.most[axis]);
          const scale = Math.max(1, radius, Math.abs(moving.least[axis]), Math.abs(moving.most[axis]),
            Math.abs(anchorBound.least[axis]), Math.abs(anchorBound.most[axis]));
          if (gap > radius + 64 * Number.EPSILON * scale) {
            // Preparation can report malformed curves even without a read.
            getMotionReader(mover);
            getMotionReader(parent);
            return "clear";
          }
        }
      }
      const speed = result.success && moving && anchorBound
        ? moving.speed + anchorBound.speed + anchorBound.turn * (Math.PI / 180) * radius : undefined;
      const half = shape?.geometry.kind === "box" ? shape.geometry.halfExtents : undefined;
      const local = half && shape && AutoMovieGeometryRigidTransform.prepareLocalPoint(shape.frame);
      const box = half ? { min: { x: -half.x, y: -half.y, z: -half.z }, max: half } : bounds;
      const distance = (point: IAutoMovieVector3 | undefined) => {
        if (!point) return undefined;
        return pointToBoundsDistance(local ? local(point) : point, box);
      };
      let uncertain = false;
      for (let i = 1; i < knots.length; ++i) {
        const from = knots[i - 1]!;
        const to = knots[i]!;
        const a = distance(sample(from, "right"));
        const b = distance(sample(to, "left"));
        if (a === undefined || b === undefined) return "absent";
        if (a === 0 || b === 0) return local ? "missed" : "undecided";
        // A terminal knot can be the float immediately before the end. Either
        // one-sided sample can certify the full piece, even without a midpoint.
        const reach = speed === undefined ? Infinity : speed * (to - from);
        if (Math.max(a, b) > reach + 16 * Number.EPSILON * Math.max(1, reach)) continue;
        const status = checkRouteSpan(from, to, speed, timeTol, (t) => distance(sample(t, "right")));
        if (status === "missed") return local ? "missed" : "undecided";
        if (status === "undecided") uncertain = true;
      }
      return uncertain ? "undecided" : "clear";
    };
  };

  // Check each active route over each piecewise-constant timeline span strictly after route start
  // against placements newly active OR moved/resized during that span (so blockers removed before
  // arrival never produce false positives while same-id moved blockers are still caught).
  // Read only start identities ahead of time. A blocked route never
  // materializes later comparisons, collision groups or trajectory probes.
  const lastRoute = new Map<IAutoMovieCompiledEnvironment, IExtractedRoute>();
  const starts = routeChecks.map((route) => {
    const layouts = new Map<string, IAutoMovieCompiledEnvironment>();
    const start = sampleEnvironmentState(timeline, route.startSecond, "right");
    if (start) {
      const grouped = groupChoicesByBody(start.choices);
      for (const body of route.targetBodyIds) {
        const entries = grouped.get(body);
        const layout = entries && layoutCache.get(bodyStateKey(body, entries));
        if (layout) {
          layouts.set(body, layout);
          lastRoute.set(layout, route);
        }
      }
    }
    return layouts;
  });
  for (const origin of differences.keys())
    if (!lastRoute.has(origin)) differences.delete(origin);
  try {
    for (const [index, rc] of routeChecks.entries()) checkRoute(index, rc);
  } finally {
    releaseSelection?.();
    prior.clear();
    indexed = undefined;
  }

  function checkRoute(index: number, rc: IExtractedRoute): void {
    const origins = starts[index]!;
    let blockedReported: boolean = false;
    for (let k: number = 0; k < timeline.length; ++k) {
      const snap = timeline[k]!;
      if (snap.from <= rc.startSecond) continue;
      const spanStart: number = Math.max(rc.startSecond, snap.from);
      const nextFrom: number = timeline[k + 1]?.from ?? rc.endSecond;
      const spanEnd: number = Math.min(rc.endSecond, nextFrom);
      if (spanEnd <= spanStart) continue;

      const activeGrouped = groupChoicesByBody(snap.choices);
      let spanHadAbsent = false;
      for (const bodyId of rc.targetBodyIds) {
        const startLayout = origins.get(bodyId);
        const activeEntries = activeGrouped.get(bodyId);
        if (!startLayout || !activeEntries) continue;
        const activeLayout = layoutCache.get(bodyStateKey(bodyId, activeEntries));
        if (!activeLayout) continue;
        const activeChanged = changed(startLayout, activeLayout);
        if (activeChanged.length === 0) continue;
        const probe = rc.moverBodyIndex === undefined ? undefined :
          prepareSpan(rc.moverBodyIndex, bodyId, spanStart, spanEnd);
        const duration = rc.endSecond - rc.startSecond;
        const points = rc.waypoints && polylineSubSpan(rc.waypoints,
          (spanStart - rc.startSecond) / duration, (spanEnd - rc.startSecond) / duration);
        for (const blocker of activeChanged) {
          const parts = shapes(activeLayout, blocker.id);
          if (!blocker.bounds && !parts.length) continue;
          let uncertain = false;
          let hit = false;
          if (rc.moverBodyIndex !== undefined) {
            for (const part of parts.length ? parts : [undefined]) {
              const bounds = part?.bounds ?? blocker.bounds;
              const status = bounds && probe ? probe(bounds, part) : "undecided";
              if (status === "absent") spanHadAbsent = true;
              if (status === "undecided") uncertain = true;
              if (status === "missed") {
                hit = true;
                break;
              }
            }
          } else if (points && points.length >= 2 && blocker.bounds && routeSegmentHitsBounds(points, blocker.bounds)) {
            // Only an explicitly supplied polyline has straight segments by definition.
            uncertain = parts.length === 0;
            hit = parts.some(({ geometry, frame, bounds }) => {
              if (!routeSegmentHitsBounds(points, bounds)) return false;
              if (geometry.kind !== "box") {
                uncertain = true;
                return false;
              }
              const max = geometry.halfExtents;
              const min = { x: -max.x, y: -max.y, z: -max.z };
              return routeSegmentHitsBounds(points.map(AutoMovieGeometryRigidTransform.prepareLocalPoint(frame)), { min, max });
            });
          }
          if (hit || uncertain) {
            findings.push(
              axisFinding(
                staging.id,
                hit ? "missed" : "undecided",
                rc.at ?? ["statements"],
                rc.id,
                `Route "${rc.id}" remainder ${hit ? "is blocked by" : "cannot be certified clear of"} "${blocker.path.join("/")}" after environment state change at ${snap.from} s.`,
                "Re-plan the route remainder from the state active at that instant.",
              ),
            );
            blockedReported = true;
            break;
          }
        }
        if (blockedReported) break;
      }
      if (!blockedReported && spanHadAbsent) {
        findings.push(
          axisFinding(
            staging.id,
            "missed",
            rc.at ?? ["statements"],
            rc.id,
            `Route "${rc.id}" remainder could not be verified after environment state change at ${snap.from} s because the moving body was absent during [${spanStart}, ${spanEnd}] s.`,
            "Ensure the moving body exists across the route interval or end the route before the change.",
          ),
        );
        blockedReported = true;
      }
      if (blockedReported) break;
    }
    for (const origin of origins.values())
      if (lastRoute.get(origin) === rc) differences.delete(origin);
    origins.clear();
  }

  const endStates = timeline[timeline.length - 1]?.choices;
  const sample = (
    second: number,
    side?: AutoMovieCompilerSide,
  ): evaluateEnvironmentAxisChanges.ISample | undefined => {
    const active = sampleEnvironmentState(timeline, second, side);
    if (!active) return undefined;
    const activeLayouts = new Map<string, IAutoMovieCompiledEnvironment>();
    const grouped = groupChoicesByBody(active.choices);
    for (const [bodyId, entries] of grouped) {
      const cached = layoutCache.get(bodyStateKey(bodyId, entries));
      if (cached) {
        for (const e of entries) activeLayouts.set(e.meta.occKey, cached);
      }
    }
    return { from: active.from, choices: active.choices, layouts: activeLayouts };
  };

  return {
    states: timeline,
    endStates,
    findings,
    layouts: layoutCache,
    layoutCompiles,
    sample,
  };
}

export namespace evaluateEnvironmentAxisChanges {
  export interface IRouteCheck {
    readonly id: string;
    readonly occKey: string;
    readonly startSecond: number;
    readonly endSecond: number;
    readonly waypoints: readonly IAutoMovieVector3[];
    readonly graph?: IAutoMovieEnvironmentRouteGraph;
  }

  export type CompiledOutcome =
    | {
        readonly success: true;
        readonly value: IAutoMovieCompiledEnvironment;
        readonly warnings?: readonly IAutoMovieCompilerFinding[];
      }
    | {
        readonly success: false;
        readonly value: IAutoMovieCompiledEnvironment | null;
        readonly errors: readonly IAutoMovieCompilerFinding[];
        readonly warnings?: readonly IAutoMovieCompilerFinding[];
      };

  export interface IProps {
    readonly staging: IAutoMovieStaging;
    readonly timed: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule">;
    readonly motion: IAutoMovieStagedMotion;
    readonly continues?: IAutoMovieStagedState | null;
    readonly readEnvironment: (
      id: string,
      scope?: readonly IAutoMovieCompilerOwner[],
    ) => IAutoMovieEnvironmentDeclaration | undefined;
    readonly compileEnvironment: (decl: IAutoMovieEnvironmentDeclaration) => CompiledOutcome;
    readonly anchors: (layout: IAutoMovieCompiledEnvironment) => readonly IAutoMovieEnvironmentAnchor[] | null;
    readonly collisionWorld: (layout: IAutoMovieCompiledEnvironment) => IAutoMovieEnvironmentCollisionWorld | null;
    readonly routes?: readonly IRouteCheck[];
  }

  export interface ISample {
    readonly from: number;
    readonly choices: Readonly<Record<string, Readonly<Record<string, string>>>>;
    readonly layouts: ReadonlyMap<string, IAutoMovieCompiledEnvironment>;
  }

  export interface IResult {
    readonly states: readonly IAutoMovieStagedMotion.IEnvironmentState[] | undefined;
    readonly endStates: Readonly<Record<string, Readonly<Record<string, string>>>> | undefined;
    readonly findings: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
    readonly layouts: ReadonlyMap<string, IAutoMovieCompiledEnvironment>;
    readonly layoutCompiles: number;
    readonly sample: (second: number, side?: AutoMovieCompilerSide) => ISample | undefined;
  }

  /**
   * Look up the active state snapshot at `(second, side)` with zero layout work.
   * Strictly before `from` (or `second === from && side === "left"`) returns the earlier state;
   * from `from` onward returns the later state.
   */
  export function sampleState(
    states: readonly IAutoMovieStagedMotion.IEnvironmentState[],
    second: number,
    side?: AutoMovieCompilerSide,
  ): IAutoMovieStagedMotion.IEnvironmentState | undefined {
    return sampleEnvironmentState(states, second, side);
  }
}

/** Split both sides of a transfer before bounding the continuous pieces. */
function routeKnots(
  motion: IAutoMovieStagedMotion,
  mover: number,
  parent: number,
  start: number,
  end: number,
): number[] | undefined {
  const knots = new Set([start, end]);
  const add = (second: number) => {
    if (second > start && second < end) knots.add(second);
  };
  const bodies = new Set([mover, parent]);
  const curves = new Set<number>();
  for (const index of bodies) {
    const body = motion.bodies[index]!;
    for (const interval of body.exists) {
      add(interval.start);
      add(interval.end);
    }
    for (const part of body.parted ?? []) {
      add(part.interval.start);
      curves.add(part.place);
      curves.add(part.attitude);
    }
    for (const placement of body.placements) {
      if (placement.interval.end <= start || placement.interval.start >= end) continue;
      add(placement.interval.start);
      add(placement.interval.end);
      if (placement.type === "held") bodies.add(placement.body);
      curves.add(placement.place);
      curves.add(placement.attitude);
    }
    for (const curve of body.coordinates) if (curve >= 0) curves.add(curve);
  }
  for (const index of curves) {
    const curve = motion.curves[index];
    if (!curve) return undefined;
    const { times, repeats } = curve;
    const period = times[times.length - 1]! - times[0]!;
    if (!(period > 0)) return undefined;
    const first = repeats ? Math.max(0, Math.floor((start - times[0]!) / period) - 1) : 0;
    const count = repeats?.count ?? 1;
    for (let pass = first; pass < count; ++pass) {
      const offset = pass * period;
      if (times[0]! + offset >= end) break;
      if (pass - first >= 4096 || !Number.isSafeInteger(pass)) return undefined;
      for (const t of times) {
        add(t + offset);
        if (knots.size > 4096) return undefined;
      }
    }
  }
  return [...knots].sort((a, b) => a - b);
}

function resolveSubPathLayout(
  rootSpace: IAutoMoviePartSpace | undefined,
  subPath: readonly string[],
):
  | { readonly status: "ok"; readonly layout: NonNullable<IAutoMoviePartSpace["layout"]> }
  | { readonly status: "error"; readonly kind: "reference" | "ambiguous"; readonly reason: string; readonly fix: string } {
  if (!rootSpace) {
    return {
      status: "error",
      kind: "reference",
      reason: `Cannot address nested occurrence ${JSON.stringify(subPath)} on an environment with no part space.`,
      fix: "Declare a part space containing the named child occurrence.",
    };
  }
  let current: IAutoMoviePartSpace = rootSpace;
  for (let index = 0; index < subPath.length; ++index) {
    const segment = subPath[index]!;
    const matches = (current.children ?? []).filter((c) => c.name === segment);
    if (matches.length === 0) {
      return {
        status: "error",
        kind: "reference",
        reason: `Child space "${segment}" does not exist in "${current.id}" for occurrence ${JSON.stringify(subPath)}.`,
        fix: "Name an existing child space in the environment hierarchy.",
      };
    }
    if (matches.length > 1) {
      return {
        status: "error",
        kind: "ambiguous",
        reason: `Child space "${segment}" is declared ${matches.length} times in "${current.id}".`,
        fix: "Give each sibling child space a unique name.",
      };
    }
    const child: IAutoMoviePartSpace.IChild = matches[0]!;
    current = child.space;
    if ("repeat" in child && child.repeat !== undefined) {
      const key = subPath[++index];
      if (key === undefined || !AutoMovieGeometryEnvironment.expandPartSpaceRepeat(child.repeat).keys.includes(key)) {
        return {
          status: "error", kind: "reference",
          reason: `Unknown member of "${segment}" in ${JSON.stringify(subPath)}.`,
          fix: "Name an active key immediately after the repeated child.",
        };
      }
      const { byKey } = child.repeat;
      if (byKey && Object.hasOwn(byKey, key)) current = byKey[key]?.space ?? current;
    }
  }
  if (!current.layout) {
    return {
      status: "error",
      kind: "reference",
      reason: `Child space ${JSON.stringify(subPath)} declares no environment layout owning state axes.`,
      fix: "Attach a layout declaration to the targeted child space.",
    };
  }
  // An occurrence can specialize an axis while retaining the layout's other axes and choices.
  const layout = current.axes
    ? { ...current.layout, axes: { ...current.layout.axes, ...current.axes } }
    : current.layout;
  return { status: "ok", layout };
}

function sampleEnvironmentState(
  states: readonly IAutoMovieStagedMotion.IEnvironmentState[],
  second: number,
  side?: AutoMovieCompilerSide,
): IAutoMovieStagedMotion.IEnvironmentState | undefined {
  if (states.length === 0) return undefined;
  let chosen = states[0]!;
  for (let i: number = 1; i < states.length; ++i) {
    const entry = states[i]!;
    if (side === "left") {
      if (entry.from < second) chosen = entry;
      else break;
    } else {
      if (entry.from <= second) chosen = entry;
      else break;
    }
  }
  return chosen;
}

function restsOnBounds(
  point: IAutoMovieVector3,
  bounds: IAutoMovieWorldBounds,
  tolerance: number,
): boolean {
  return (
    point.x >= bounds.min.x - tolerance &&
    point.x <= bounds.max.x + tolerance &&
    point.z >= bounds.min.z - tolerance &&
    point.z <= bounds.max.z + tolerance &&
    Math.abs(point.y - bounds.max.y) <= tolerance
  );
}

function pointToBoundsDistance(
  point: IAutoMovieVector3,
  bounds: IAutoMovieWorldBounds,
): number {
  const dx: number =
    point.x < bounds.min.x ? bounds.min.x - point.x : point.x > bounds.max.x ? point.x - bounds.max.x : 0;
  const dy: number =
    point.y < bounds.min.y ? bounds.min.y - point.y : point.y > bounds.max.y ? point.y - bounds.max.y : 0;
  const dz: number =
    point.z < bounds.min.z ? bounds.min.z - point.z : point.z > bounds.max.z ? point.z - bounds.max.z : 0;
  return AutoMovieGeometryMath.hypot(dx, AutoMovieGeometryMath.hypot(dy, dz));
}

function polylineSubSpan(
  waypoints: readonly IAutoMovieVector3[],
  startFraction: number,
  endFraction: number,
): readonly IAutoMovieVector3[] {
  if (waypoints.length < 2) return waypoints;
  const f0: number = Math.min(1, Math.max(0, startFraction));
  const f1: number = Math.min(1, Math.max(f0, endFraction));
  if (f1 <= f0) return [];
  const segLengths: number[] = [];
  let total: number = 0;
  for (let i: number = 0; i + 1 < waypoints.length; ++i) {
    const a = waypoints[i]!;
    const b = waypoints[i + 1]!;
    const len = AutoMovieGeometryMath.hypot(b.x - a.x, AutoMovieGeometryMath.hypot(b.y - a.y, b.z - a.z));
    segLengths.push(len);
    total += len;
  }
  if (total <= 1e-12) return waypoints;
  const d0: number = total * f0;
  const d1: number = total * f1;
  const out: IAutoMovieVector3[] = [];
  let acc: number = 0;
  for (let i: number = 0; i < segLengths.length; ++i) {
    const segLen = segLengths[i]!;
    const nextAcc: number = acc + segLen;
    if (nextAcc >= d0 - 1e-12 && acc <= d1 + 1e-12 && segLen > 1e-12) {
      const a = waypoints[i]!;
      const b = waypoints[i + 1]!;
      const u0: number = Math.min(1, Math.max(0, (d0 - acc) / segLen));
      const u1: number = Math.min(1, Math.max(0, (d1 - acc) / segLen));
      if (out.length === 0) {
        out.push({
          x: a.x + (b.x - a.x) * u0,
          y: a.y + (b.y - a.y) * u0,
          z: a.z + (b.z - a.z) * u0,
        });
      }
      out.push({
        x: a.x + (b.x - a.x) * u1,
        y: a.y + (b.y - a.y) * u1,
        z: a.z + (b.z - a.z) * u1,
      });
    }
    acc = nextAcc;
  }
  return out;
}

function routeSegmentHitsBounds(
  waypoints: readonly IAutoMovieVector3[],
  bounds: IAutoMovieWorldBounds,
): boolean {
  for (let i: number = 0; i + 1 < waypoints.length; ++i) {
    const a = waypoints[i]!;
    const b = waypoints[i + 1]!;
    let tMin: number = 0;
    let tMax: number = 1;
    const axes: readonly (readonly [number, number, number, number])[] = [
      [a.x, b.x - a.x, bounds.min.x, bounds.max.x],
      [a.y, b.y - a.y, bounds.min.y, bounds.max.y],
      [a.z, b.z - a.z, bounds.min.z, bounds.max.z],
    ];
    let hit: boolean = true;
    for (const [origin, dir, lo, hi] of axes) {
      if (dir === 0) {
        if (origin < lo || origin > hi) {
          hit = false;
          break;
        }
      } else {
        let t1: number = (lo - origin) / dir;
        let t2: number = (hi - origin) / dir;
        if (t1 > t2) {
          const tmp = t1;
          t1 = t2;
          t2 = tmp;
        }
        if (t1 > tMin) tMin = t1;
        if (t2 < tMax) tMax = t2;
        if (tMin > tMax) {
          hit = false;
          break;
        }
      }
    }
    if (hit) return true;
  }
  return false;
}

function axisFinding(
  stagingId: string,
  kind: AutoMovieStagingFindingKind,
  segments: readonly (string | number)[],
  value: string,
  reason: string,
  fix: string,
): IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind> {
  return {
    domain: "compiler",
    producer: "staging.environmentAxes",
    severity: "error",
    kind,
    path: "",
    segments,
    sources: [],
    iterations: [],
    value,
    expected: `Valid environment axis state in staging "${stagingId}"`,
    reason,
    fix,
  };
}
