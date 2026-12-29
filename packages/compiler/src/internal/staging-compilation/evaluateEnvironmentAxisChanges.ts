import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingFindingKind,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerRegistry,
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
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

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
): evaluateEnvironmentAxisChanges.IResult {
  const { staging, motion, continues, readEnvironment, compileEnvironment } = props;
  const setEntries: { readonly index: number; readonly change: IAutoMovieStagingChangeSet }[] = [];
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const stmt = staging.statements[i]!;
    if (stmt.type === "set") {
      setEntries.push({ index: i, change: stmt });
    }
  }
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
    const base: Record<string, string> = {};
    const axes = meta.targetAxes;
    if (axes) {
      for (const [axisName, states] of Object.entries(axes)) {
        if (states.length > 0) base[axisName] = states[0]!;
      }
    }
    if (meta.targetChoices) {
      for (const [axisName, value] of Object.entries(meta.targetChoices)) {
        base[axisName] = value;
      }
    }
    // Inherited continuation states supersede the shared environment's initial default choices;
    // any `set` statement at `startSecond` in the continuing staging still overrides them.
    const carried = inheritedStates?.[meta.occKey];
    if (carried) {
      for (const [axisName, value] of Object.entries(carried)) {
        base[axisName] = value;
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
  const changeSeconds = new Map<string, number>();
  const edgeSeconds = new Map<string, number>();
  for (const ev of motion.events) {
    const full = addressKey(ev.statement.path);
    const leaf = ev.statement.path[ev.statement.path.length - 1];
    if (ev.kind === "change") {
      if (!changeSeconds.has(full)) changeSeconds.set(full, ev.second);
      if (leaf !== undefined && !changeSeconds.has(leaf)) changeSeconds.set(leaf, ev.second);
    } else if (ev.kind === "begin" || ev.kind === "end") {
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
    readonly change: IAutoMovieStagingChangeSet;
    readonly occKey: string;
    readonly second: number;
  }
  const resolvedSets: IResolvedSet[] = [];
  for (const { index, change } of setEntries) {
    const looked = resolveOccurrence(change.occurrence);
    if (looked.status === "error") {
      findings.push(
        axisFinding(
          staging.id,
          looked.kind,
          ["statements", index, "occurrence"],
          change.id,
          looked.reason,
          looked.fix,
        ),
      );
      continue;
    }
    const meta = looked.meta;
    ensureOccurrence(meta);
    const axes = meta.targetAxes;
    if (axes !== undefined) {
      const allowed = Object.hasOwn(axes, change.axis) ? axes[change.axis] : undefined;
      if (allowed === undefined) {
        findings.push(
          axisFinding(
            staging.id,
            "reference",
            ["statements", index, "axis"],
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
            ["statements", index, "to"],
            change.to,
            `Axis "${change.axis}" of ${JSON.stringify(change.occurrence)} admits [${allowed.join(", ")}], not "${change.to}".`,
            `Set axis "${change.axis}" to one of its declared states.`,
          ),
        );
        continue;
      }
    }
    const second = changeSeconds.get(change.id) ?? resolveInstant(change.at);
    if (second === null) {
      findings.push(
        axisFinding(
          staging.id,
          "reference",
          ["statements", index, "at"],
          change.id,
          `State change "${change.id}" references an unresolved instant.`,
          "Reference a declared instant or statement edge.",
        ),
      );
      continue;
    }
    resolvedSets.push({ index, change, occKey: meta.occKey, second });
  }

  // Sort by solved second, preserving declaration order on ties.
  resolvedSets.sort((a, b) => (Math.abs(a.second - b.second) <= timeTol ? a.index - b.index : a.second - b.second));

  const cloneStateMap = (
    src: ReadonlyMap<string, Readonly<Record<string, string>>>,
  ): Readonly<Record<string, Readonly<Record<string, string>>>> => {
    const out: Record<string, Readonly<Record<string, string>>> = {};
    for (const key of [...src.keys()].sort(compareText)) {
      const choices = src.get(key)!;
      const sorted: Record<string, string> = {};
      for (const axis of Object.keys(choices).sort(compareText)) sorted[axis] = choices[axis]!;
      out[key] = sorted;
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
    while (cursor < resolvedSets.length && Math.abs(resolvedSets[cursor]!.second - t) <= timeTol) {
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
          axisFinding(
            staging.id,
            "conflict",
            ["statements", item.index],
            item.change.id,
            `Conflicting environment state changes "${earlier.change.id}" and "${item.change.id}" both set axis "${item.change.axis}" of ${JSON.stringify(item.change.occurrence)} at ${t} s; "${earlier.change.id}" holds.`,
            "Remove or separate one of the conflicting state changes.",
          ),
        );
        continue;
      }
      seenAxis.set(axisKey, item);
      const bucket = current.get(item.occKey);
      if (bucket) {
        bucket[item.change.axis] = item.change.to;
        touched.add(item.occKey);
      }
    }

    const afterSnapshot = cloneStateMap(current);
    if (Math.abs(t - startSecond) <= timeTol) {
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

  const groupChoicesByBody = (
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
    const baseDecl = envBodies.get(bodyId)?.decl;
    if (!baseDecl) return null;
    let decl: IAutoMovieEnvironmentDeclaration = baseDecl;
    for (const { meta, choices } of entries) {
      decl =
        meta.subPath.length === 0
          ? { ...decl, choices: { ...decl.choices, ...choices } }
          : applyChoicesAtSubPath(decl, meta.subPath, choices);
    }
    const result = compileEnvironment(decl);
    ++layoutCompiles;
    if (!result.success && result.errors.length > 0 && !compiledFaultKeys.has(cacheKey)) {
      compiledFaultKeys.add(cacheKey);
      const bodyIndex: number = staging.bodies.findIndex((b) => b.id === bodyId);
      const baseSegments: readonly (string | number)[] = bodyIndex >= 0 ? ["bodies", bodyIndex, "rig"] : ["bodies"];
      for (const err of result.errors) {
        findings.push(
          axisFinding(
            staging.id,
            "conflict",
            baseSegments,
            bodyId,
            `Environment "${decl.id}" failed in state ${JSON.stringify(entries.map((e) => e.choices))}: ${err.reason}`,
            err.fix,
          ),
        );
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
    return second >= start - timeTol && second <= end + timeTol;
  };

  const bodyHasReplacementSupportAt = (
    bodyId: string,
    second: number,
    envBodyId: string,
    removedBySuffix: ReadonlyMap<string, IAutoMovieCompiledEnvironment["placements"][number]>,
    removed: readonly IAutoMovieCompiledEnvironment["placements"][number][],
  ): boolean => {
    for (const stmt of staging.statements) {
      if (stmt.type !== "relation") continue;
      const isA: boolean = stmt.a.type === "body" && stmt.a.body === bodyId;
      const isB: boolean = stmt.b.type === "body" && stmt.b.body === bodyId;
      if (!isA && !isB) continue;
      // Relation must begin at the transition instant (within time tolerance).
      const { start: relStart, end: relEnd } = intervalBounds(stmt.during);
      if (Math.abs(relStart - second) > timeTol || relEnd <= second + timeTol) continue;
      // Relation must actually constrain vertical support (`y` absent means held at 0; `open` means unconstrained).
      if (stmt.hold?.y?.type === "open") continue;
      const other = isA ? stmt.b : stmt.a;
      if (other.type === "world") return true;
      if (other.type === "body") {
        if (other.body === bodyId) continue;
        const otherBody = bodyById.get(other.body);
        if (!otherBody || !bodyExistsAt(otherBody, second)) continue;
        if (other.body === envBodyId && other.frame !== undefined) {
          const isRemoved: boolean =
            removedBySuffix.has(other.frame) ||
            removed.some((r) => r.path[0] === other.frame || r.id.endsWith(`/${other.frame}`));
          if (isRemoved) continue;
        }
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

      const nextIds = new Set(nextLayout.placements.map((p) => p.id));
      const removed = prevLayout.placements.filter((p) => !nextIds.has(p.id));
      if (removed.length === 0) continue;

      const removedBySuffix = new Map<string, IAutoMovieCompiledEnvironment["placements"][number]>();
      for (const rem of removed) {
        removedBySuffix.set(rem.id, rem);
        if (rem.path.length > 0) removedBySuffix.set(rem.path.join("/"), rem);
      }

      for (let bIdx: number = 0; bIdx < staging.bodies.length; ++bIdx) {
        const body = staging.bodies[bIdx]!;
        if (body.fixed) continue;
        const startInfo = bodyStartAt(body);
        if (!startInfo) continue;

        // 1. Body whose support ended at `tr.second` (unless given real surviving replacement support at `tr.second`).
        const startedBefore: boolean = startInfo.second < tr.second - timeTol;
        if (startedBefore && !bodyHasReplacementSupportAt(body.id, tr.second, bodyId, removedBySuffix, removed)) {
          let lostSupport: IAutoMovieCompiledEnvironment["placements"][number] | undefined;
          if (startInfo.supportBody === bodyId && startInfo.supportFrame !== undefined) {
            lostSupport =
              removedBySuffix.get(startInfo.supportFrame) ??
              removed.find((r) => r.path[0] === startInfo.supportFrame || r.id.endsWith(`/${startInfo.supportFrame}`));
          }
          if (!lostSupport) {
            for (const rem of removed) {
              if (!rem.bounds) continue;
              if (restsOnBounds(startInfo.position, rem.bounds, Math.max(staging.tolerance.distance * 10, 0.05))) {
                lostSupport = rem;
                break;
              }
            }
          }
          if (lostSupport) {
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
        if (Math.abs(startInfo.second - tr.second) <= timeTol) {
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
            const rounded: number = Math.round(nearest.distance * 1000) / 1000;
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

  // Extract active path/route statements from `staging.statements` plus any caller-provided routes.
  // For declared `path` statements, sample the ACTUAL compiled trajectory remainder from `motion`
  // over `[tr.second, endSecond]` so points, straight/arc/clothoid routes, surface and rate courses
  // are all checked against the true compiled motion.
  const motionBodyIndex = new Map<string, number>();
  for (let i: number = 0; i < motion.bodies.length; ++i) {
    motionBodyIndex.set(motion.bodies[i]!.id, i);
  }
  interface IExtractedRoute {
    readonly id: string;
    readonly statementIndex?: number;
    readonly moverBodyIndex?: number;
    readonly targetBodyIds: readonly string[];
    readonly startSecond: number;
    readonly endSecond: number;
    readonly waypoints?: readonly IAutoMovieVector3[];
  }
  const routeChecks: IExtractedRoute[] = [];
  for (let i: number = 0; i < staging.statements.length; ++i) {
    const stmt = staging.statements[i]!;
    if (stmt.type !== "path") continue;
    const { start: rStart, end: rEnd } = intervalBounds(stmt.during);
    if (rEnd <= rStart + timeTol) continue;
    const course = stmt.course;
    if (course.type === "points") {
      const moverIdx = course.frame.type === "body" ? motionBodyIndex.get(course.frame.body) : undefined;
      const moverBody = course.frame.type === "body" ? bodyById.get(course.frame.body) : undefined;
      const moverStart = moverBody ? bodyStartAt(moverBody)?.position : undefined;
      const fallbackWaypoints: IAutoMovieVector3[] = [];
      if (moverStart) fallbackWaypoints.push(moverStart);
      for (const pt of course.points) fallbackWaypoints.push(pt.place);
      if (moverIdx !== undefined || fallbackWaypoints.length >= 2) {
        const targetBodyIds =
          course.in.type === "body" && envBodies.has(course.in.body)
            ? [course.in.body]
            : [...envBodies.keys()];
        routeChecks.push({
          id: stmt.id,
          statementIndex: i,
          moverBodyIndex: moverIdx,
          targetBodyIds,
          startSecond: rStart,
          endSecond: rEnd,
          waypoints: fallbackWaypoints.length >= 2 ? fallbackWaypoints : undefined,
        });
      }
    } else if (course.type === "route") {
      const moverIdx = course.frame.type === "body" ? motionBodyIndex.get(course.frame.body) : undefined;
      if (moverIdx !== undefined) {
        const ontoEnvs = (course.onto ?? []).filter((id) => envBodies.has(id));
        const targetBodyIds =
          ontoEnvs.length > 0
            ? ontoEnvs
            : course.in.type === "body" && envBodies.has(course.in.body)
              ? [course.in.body]
              : [...envBodies.keys()];
        routeChecks.push({
          id: stmt.id,
          statementIndex: i,
          moverBodyIndex: moverIdx,
          targetBodyIds,
          startSecond: rStart,
          endSecond: rEnd,
        });
      }
    } else if (course.type === "surface") {
      const moverIdx = course.frame.type === "body" ? motionBodyIndex.get(course.frame.body) : undefined;
      if (moverIdx !== undefined) {
        const targetBodyIds = [...envBodies.keys()];
        routeChecks.push({
          id: stmt.id,
          statementIndex: i,
          moverBodyIndex: moverIdx,
          targetBodyIds,
          startSecond: rStart,
          endSecond: rEnd,
        });
      }
    }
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

  // Prepare one motion reader lazily per mover body, preserving any prepare findings, and sample
  // active spans adaptively using staging distance/time tolerances rather than a fixed step count.
  const readersByBody = new Map<
    number,
    ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"]
  >();
  const getMotionReader = (
    bodyIndex: number,
  ): ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"] => {
    const cached = readersByBody.get(bodyIndex);
    if (cached !== undefined) return cached;
    const prepared = AutoMovieKinematicsMotionPlaying.prepare({
      motion,
      bodies: new Int32Array([bodyIndex]),
    });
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

  const distTol: number = Math.max(staging.tolerance.distance, 1e-6);
  const maxChord: number = Math.max(staging.tolerance.distance * 25, 0.05);
  const maxSagitta: number = Math.max(staging.tolerance.distance * 2, 0.002);

  const collectCurveKnots = (
    bodyIndex: number,
    fromSecond: number,
    toSecond: number,
  ): readonly number[] => {
    const body = motion.bodies[bodyIndex];
    if (!body) return [];
    const knots: number[] = [];
    for (const placement of body.placements) {
      if (placement.interval.end <= fromSecond + timeTol || placement.interval.start >= toSecond - timeTol) {
        continue;
      }
      if (placement.interval.start > fromSecond + timeTol && placement.interval.start < toSecond - timeTol) {
        knots.push(placement.interval.start);
      }
      if (placement.interval.end > fromSecond + timeTol && placement.interval.end < toSecond - timeTol) {
        knots.push(placement.interval.end);
      }
      const curve = motion.curves[placement.place];
      if (!curve || curve.times.length < 2) continue;
      const times = curve.times;
      const period: number = times[times.length - 1]! - times[0]!;
      const passes: number = curve.repeats ? curve.repeats.count : 1;
      for (let pass: number = 0; pass < passes; ++pass) {
        const offset: number = pass * period;
        if (times[0]! + offset >= toSecond - timeTol) break;
        if (times[times.length - 1]! + offset <= fromSecond + timeTol) continue;
        for (let i: number = 0; i < times.length; ++i) {
          const t: number = times[i]! + offset;
          if (t > fromSecond + timeTol && t < toSecond - timeTol) {
            knots.push(t);
          }
        }
      }
    }
    knots.sort((a, b) => a - b);
    return knots;
  };

  const sampleCompiledSpan = (
    bodyIndex: number,
    fromSecond: number,
    toSecond: number,
  ): { readonly points: readonly IAutoMovieVector3[]; readonly hadAbsent: boolean } => {
    const reader = getMotionReader(bodyIndex);
    let hadAbsent: boolean = false;
    const readAt = (sec: number, side: AutoMovieCompilerSide): IAutoMovieVector3 | null => {
      const sample = reader.read({ second: sec, side });
      const bodySample = sample.bodies[bodyIndex];
      if (bodySample?.type === "present" && bodySample.frames.length >= 3) {
        return {
          x: bodySample.frames[0]!,
          y: bodySample.frames[1]!,
          z: bodySample.frames[2]!,
        };
      }
      hadAbsent = true;
      return null;
    };
    const span: number = Math.max(0, toSecond - fromSecond);
    if (span <= timeTol) return { points: [], hadAbsent: false };
    const baseStep: number = Math.max(staging.tolerance.time * 100, 0.1);
    const initialSegments: number = Math.max(4, Math.ceil(span / baseStep));
    const gridTimes: number[] = [fromSecond, toSecond];
    for (let s: number = 1; s < initialSegments; ++s) {
      gridTimes.push(fromSecond + (span * s) / initialSegments);
    }
    for (const knot of collectCurveKnots(bodyIndex, fromSecond, toSecond)) {
      gridTimes.push(knot);
    }
    gridTimes.sort((a, b) => a - b);
    const uniqueTimes: number[] = [gridTimes[0]!];
    for (let i: number = 1; i < gridTimes.length; ++i) {
      if (gridTimes[i]! - uniqueTimes[uniqueTimes.length - 1]! > timeTol) {
        uniqueTimes.push(gridTimes[i]!);
      }
    }
    if (uniqueTimes[uniqueTimes.length - 1]! < toSecond - timeTol) {
      uniqueTimes.push(toSecond);
    } else {
      uniqueTimes[uniqueTimes.length - 1] = toSecond;
    }

    const samples: { readonly t: number; readonly p: IAutoMovieVector3 }[] = [];
    for (let s: number = 0; s < uniqueTimes.length; ++s) {
      const sec: number = uniqueTimes[s]!;
      const side: AutoMovieCompilerSide = s === uniqueTimes.length - 1 ? "left" : "right";
      const pt = readAt(sec, side);
      if (pt !== null) samples.push({ t: sec, p: pt });
    }
    if (samples.length < 2) return { points: samples.map((s) => s.p), hadAbsent };

    const out: IAutoMovieVector3[] = [samples[0]!.p];
    const bisect = (
      t0: number,
      p0: IAutoMovieVector3,
      t1: number,
      p1: IAutoMovieVector3,
      depth: number,
    ): void => {
      if (depth < 12 && t1 - t0 > timeTol * 2) {
        const chord: number = AutoMovieGeometryMath.hypot(
          p1.x - p0.x,
          AutoMovieGeometryMath.hypot(p1.y - p0.y, p1.z - p0.z),
        );
        // Always probe the midpoint for shallow intervals so curved excursions whose endpoints
        // coincide (`chord <= maxChord`) cannot tunnel past a blocker near the excursion apex.
        if (chord > maxChord || depth < 2) {
          const tm: number = 0.5 * (t0 + t1);
          const pm = readAt(tm, "right");
          if (pm !== null) {
            const mx: number = 0.5 * (p0.x + p1.x);
            const my: number = 0.5 * (p0.y + p1.y);
            const mz: number = 0.5 * (p0.z + p1.z);
            const sagitta: number = AutoMovieGeometryMath.hypot(
              pm.x - mx,
              AutoMovieGeometryMath.hypot(pm.y - my, pm.z - mz),
            );
            if (chord > maxChord || sagitta > maxSagitta) {
              bisect(t0, p0, tm, pm, depth + 1);
              bisect(tm, pm, t1, p1, depth + 1);
              return;
            }
          }
        }
      }
      out.push(p1);
    };
    for (let i: number = 0; i + 1 < samples.length; ++i) {
      bisect(samples[i]!.t, samples[i]!.p, samples[i + 1]!.t, samples[i + 1]!.p, 0);
    }
    return { points: out, hadAbsent };
  };

  // Check each active route over each piecewise-constant timeline span strictly after route start
  // against placements newly active OR moved/resized during that span (so blockers removed before
  // arrival never produce false positives while same-id moved blockers are still caught).
  for (const rc of routeChecks) {
    const startSnap = sampleEnvironmentState(timeline, rc.startSecond, "right");
    const startGrouped = startSnap ? groupChoicesByBody(startSnap.choices) : new Map();
    let blockedReported: boolean = false;
    for (let k: number = 0; k < timeline.length; ++k) {
      const snap = timeline[k]!;
      if (snap.from <= rc.startSecond + timeTol) continue;
      const spanStart: number = Math.max(rc.startSecond, snap.from);
      const nextFrom: number = timeline[k + 1]?.from ?? rc.endSecond;
      const spanEnd: number = Math.min(rc.endSecond, nextFrom);
      if (spanEnd <= spanStart + timeTol) continue;

      let spanWaypoints: readonly IAutoMovieVector3[] = [];
      let spanHadAbsent: boolean = false;
      if (rc.moverBodyIndex !== undefined) {
        const sampled = sampleCompiledSpan(rc.moverBodyIndex, spanStart, spanEnd);
        spanWaypoints = sampled.points;
        spanHadAbsent = sampled.hadAbsent;
      }
      if (spanWaypoints.length < 2 && rc.waypoints !== undefined) {
        const dur: number = rc.endSecond - rc.startSecond;
        const f0: number = (spanStart - rc.startSecond) / dur;
        const f1: number = (spanEnd - rc.startSecond) / dur;
        spanWaypoints = polylineSubSpan(rc.waypoints, f0, f1);
      }

      const activeGrouped = groupChoicesByBody(snap.choices);
      let hadChangedBlockers: boolean = false;
      for (const bodyId of rc.targetBodyIds) {
        const startEntries = startGrouped.get(bodyId);
        const activeEntries = activeGrouped.get(bodyId);
        if (!startEntries || !activeEntries) continue;
        const startLayout = layoutCache.get(bodyStateKey(bodyId, startEntries));
        const activeLayout = layoutCache.get(bodyStateKey(bodyId, activeEntries));
        if (!startLayout || !activeLayout) continue;
        const startBoundsById = new Map<string, IAutoMovieWorldBounds | null>();
        for (const p of startLayout.placements) {
          startBoundsById.set(p.id, p.bounds);
        }
        const activeChanged = activeLayout.placements.filter((p) => {
          if (p.bounds === null) return false;
          if (!startBoundsById.has(p.id)) return true;
          return !sameBounds(startBoundsById.get(p.id) ?? null, p.bounds, distTol);
        });
        if (activeChanged.length > 0) hadChangedBlockers = true;
        if (spanWaypoints.length < 2) continue;
        for (const blocker of activeChanged) {
          if (routeSegmentHitsBounds(spanWaypoints, blocker.bounds!)) {
            findings.push(
              axisFinding(
                staging.id,
                "missed",
                rc.statementIndex !== undefined ? ["statements", rc.statementIndex] : ["statements"],
                rc.id,
                `Route "${rc.id}" remainder is blocked by "${blocker.path.join("/")}" after environment state change at ${snap.from} s.`,
                "Re-plan the route remainder from the state active at that instant.",
              ),
            );
            blockedReported = true;
            break;
          }
        }
        if (blockedReported) break;
      }
      if (!blockedReported && spanHadAbsent && hadChangedBlockers) {
        findings.push(
          axisFinding(
            staging.id,
            "missed",
            rc.statementIndex !== undefined ? ["statements", rc.statementIndex] : ["statements"],
            rc.id,
            `Route "${rc.id}" remainder could not be verified after environment state change at ${snap.from} s because the moving body was absent during [${spanStart}, ${spanEnd}] s.`,
            "Ensure the moving body exists across the route interval or end the route before the change.",
          ),
        );
        blockedReported = true;
      }
      if (blockedReported) break;
    }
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
    readonly motion: IAutoMovieStagedMotion;
    readonly continues?: IAutoMovieStagedState | null;
    readonly readEnvironment: (
      id: string,
      scope?: readonly IAutoMovieCompilerOwner[],
    ) => IAutoMovieEnvironmentDeclaration | undefined;
    readonly compileEnvironment: (decl: IAutoMovieEnvironmentDeclaration) => CompiledOutcome;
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
  for (const segment of subPath) {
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
    current = matches[0]!.space;
  }
  if (!current.layout) {
    return {
      status: "error",
      kind: "reference",
      reason: `Child space ${JSON.stringify(subPath)} declares no environment layout owning state axes.`,
      fix: "Attach a layout declaration to the targeted child space.",
    };
  }
  return { status: "ok", layout: current.layout };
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

function sameBounds(
  a: IAutoMovieWorldBounds | null,
  b: IAutoMovieWorldBounds,
  tolerance: number,
): boolean {
  if (a === null) return false;
  return (
    Math.abs(a.min.x - b.min.x) <= tolerance &&
    Math.abs(a.min.y - b.min.y) <= tolerance &&
    Math.abs(a.min.z - b.min.z) <= tolerance &&
    Math.abs(a.max.x - b.max.x) <= tolerance &&
    Math.abs(a.max.y - b.max.y) <= tolerance &&
    Math.abs(a.max.z - b.max.z) <= tolerance
  );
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
      if (Math.abs(dir) <= 1e-12) {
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

function applyChoicesAtSubPath(
  decl: IAutoMovieEnvironmentDeclaration,
  subPath: readonly string[],
  choices: Readonly<Record<string, string>>,
): IAutoMovieEnvironmentDeclaration {
  if (!decl.space || subPath.length === 0) return { ...decl, choices };
  const updateSpace = (
    space: IAutoMoviePartSpace,
    remaining: readonly string[],
  ): IAutoMoviePartSpace => {
    if (remaining.length === 0) {
      return space.layout
        ? { ...space, layout: { ...space.layout, choices: { ...space.layout.choices, ...choices } } }
        : space;
    }
    if (!space.children?.length) return space;
    const [head, ...tail] = remaining;
    let changed: boolean = false;
    const nextChildren = space.children.map((child) => {
      if (child.name !== head) return child;
      const updated = updateSpace(child.space, tail);
      if (updated === child.space) return child;
      changed = true;
      return { ...child, space: updated };
    });
    return changed ? { ...space, children: nextChildren } : space;
  };
  return { ...decl, space: updateSpace(decl.space, subPath) };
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
