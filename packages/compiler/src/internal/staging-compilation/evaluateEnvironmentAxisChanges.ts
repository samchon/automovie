import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieStagingFindingKind,
  IAutoMovieCompiledEnvironment,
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

/**
 * Evaluate D2 (#8788) staged environment axis changes (`type: "set"`) over one played staging.
 *
 * Performs zero environment lookups or layout compilations when the staging declares no
 * `set` changes and continues no environment states. Otherwise compiles each distinct
 * `(occurrence, choices)` combination at most once (`<= k + 1` layouts for `k` changes,
 * `0` on repeated combinations, `0` during sampling), checks same-instant conflicts,
 * support loss on removed placements, pieces starting beside ended matter, and route
 * interruption across transitions.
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

  // Resolve an occurrence path (e.g. ["market"] or ["market", "stallA"]) to its owning staging environment body.
  const resolveOccurrence = (
    occurrence: readonly [string, ...string[]],
  ): {
    readonly occKey: string;
    readonly bodyId: string;
    readonly decl: IAutoMovieEnvironmentDeclaration;
    readonly subPath: readonly string[];
  } | null => {
    const rootId: string = occurrence[0];
    const direct = envBodies.get(rootId);
    if (direct) {
      return {
        occKey: JSON.stringify(occurrence),
        bodyId: direct.bodyId,
        decl: direct.decl,
        subPath: occurrence.slice(1),
      };
    }
    for (const entry of envBodies.values()) {
      if (entry.decl.id === rootId) {
        return {
          occKey: JSON.stringify(occurrence),
          bodyId: entry.bodyId,
          decl: entry.decl,
          subPath: occurrence.slice(1),
        };
      }
    }
    return null;
  };

  // Build initial choice maps per tracked occurrence.
  const initialChoices = new Map<string, Record<string, string>>();
  const occurrenceMeta = new Map<
    string,
    {
      readonly occurrence: readonly [string, ...string[]];
      readonly bodyId: string;
      readonly decl: IAutoMovieEnvironmentDeclaration;
      readonly subPath: readonly string[];
    }
  >();

  const ensureOccurrence = (
    occurrence: readonly [string, ...string[]],
    meta: {
      readonly occKey: string;
      readonly bodyId: string;
      readonly decl: IAutoMovieEnvironmentDeclaration;
      readonly subPath: readonly string[];
    },
  ): Record<string, string> => {
    const existing = initialChoices.get(meta.occKey);
    if (existing) return existing;
    occurrenceMeta.set(meta.occKey, { ...meta, occurrence });
    const base: Record<string, string> = {};
    const axes = meta.decl.axes;
    if (axes) {
      for (const [axisName, states] of Object.entries(axes)) {
        if (states.length > 0) base[axisName] = states[0]!;
      }
    }
    if (meta.decl.choices) {
      for (const [axisName, value] of Object.entries(meta.decl.choices)) {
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
        const parsed = JSON.parse(occKey) as unknown;
        if (Array.isArray(parsed) && parsed.length > 0 && parsed.every((s) => typeof s === "string")) {
          const occ = parsed as [string, ...string[]];
          const meta = resolveOccurrence(occ);
          if (meta) ensureOccurrence(occ, meta);
        }
      } catch {
        // Ignore malformed external keys.
      }
    }
  }

  // Build instant & solved change-event lookups from played motion.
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

  const intervalStart = (interval: IAutoMovieStagingInterval): number | null => {
    if (interval.type === "interval") {
      return interval.from === null ? startSecond : resolveInstant(interval.from);
    }
    return interval.from === null ? startSecond : resolveInstant(interval.from);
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
    const meta = resolveOccurrence(change.occurrence);
    if (!meta) {
      findings.push(
        axisFinding(
          staging.id,
          "reference",
          ["statements", index, "occurrence"],
          change.id,
          `Environment occurrence ${JSON.stringify(change.occurrence)} is not present in staging "${staging.id}".`,
          "Name an environment body occurrence declared in this staging.",
        ),
      );
      continue;
    }
    ensureOccurrence(change.occurrence, meta);
    const axes = meta.decl.axes;
    if (axes !== undefined) {
      const allowed = Object.hasOwn(axes, change.axis) ? axes[change.axis] : undefined;
      if (allowed === undefined) {
        findings.push(
          axisFinding(
            staging.id,
            "reference",
            ["statements", index, "axis"],
            change.axis,
            `Environment "${meta.decl.id}" declares no axis "${change.axis}".`,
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
            `Axis "${change.axis}" of environment "${meta.decl.id}" admits [${allowed.join(", ")}], not "${change.to}".`,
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
    for (const key of [...src.keys()].sort()) {
      const choices = src.get(key)!;
      const sorted: Record<string, string> = {};
      for (const axis of Object.keys(choices).sort()) sorted[axis] = choices[axis]!;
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

  // Compile each unique (occurrence, choices) combination AT MOST ONCE (`<= k + 1` layouts,
  // 0 on repeated combinations, 0 during sampling).
  const layoutCache = new Map<string, IAutoMovieCompiledEnvironment>();
  let layoutCompiles: number = 0;
  const layoutKeyOf = (occKey: string, choices: Readonly<Record<string, string>>): string =>
    `${occKey}\0${JSON.stringify(choices)}`;

  const compileOnce = (
    occKey: string,
    choices: Readonly<Record<string, string>>,
  ): IAutoMovieCompiledEnvironment | null => {
    const cacheKey: string = layoutKeyOf(occKey, choices);
    const hit = layoutCache.get(cacheKey);
    if (hit !== undefined) return hit;
    const meta = occurrenceMeta.get(occKey);
    if (!meta) return null;
    const declWithChoices: IAutoMovieEnvironmentDeclaration =
      meta.subPath.length === 0
        ? { ...meta.decl, choices }
        : applyChoicesAtSubPath(meta.decl, meta.subPath, choices);
    const compiled = compileEnvironment(declWithChoices);
    ++layoutCompiles;
    if (compiled !== null) layoutCache.set(cacheKey, compiled);
    return compiled;
  };

  for (const snap of timeline) {
    for (const [occKey, choices] of Object.entries(snap.choices)) {
      compileOnce(occKey, choices);
    }
  }

  const bodyHasSupportAt = (bodyId: string, second: number): boolean => {
    for (const stmt of staging.statements) {
      if (stmt.type !== "relation") continue;
      const involvesBody: boolean =
        (stmt.a.type === "body" && stmt.a.body === bodyId) ||
        (stmt.b.type === "body" && stmt.b.body === bodyId);
      if (!involvesBody) continue;
      const fromSec = intervalStart(stmt.during);
      if (fromSec !== null && Math.abs(fromSec - second) <= timeTol) return true;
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
    const startSec: number = body.exists ? (intervalStart(body.exists) ?? startSecond) : startSecond;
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
    for (const occKey of tr.touchedOccurrences) {
      const beforeChoices = tr.before[occKey];
      const afterChoices = tr.after[occKey];
      if (!beforeChoices || !afterChoices) continue;
      const prevLayout = layoutCache.get(layoutKeyOf(occKey, beforeChoices));
      const nextLayout = layoutCache.get(layoutKeyOf(occKey, afterChoices));
      if (!prevLayout || !nextLayout) continue;
      const meta = occurrenceMeta.get(occKey);
      if (!meta) continue;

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

        // 1. Body whose support ended at `tr.second` (unless given another support at `tr.second`).
        const startedBefore: boolean = startInfo.second < tr.second - timeTol;
        if (startedBefore && !bodyHasSupportAt(body.id, tr.second)) {
          let lostSupport: IAutoMovieCompiledEnvironment["placements"][number] | undefined;
          if (startInfo.supportBody === meta.bodyId && startInfo.supportFrame !== undefined) {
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
                "Provide another support statement at that instant or keep the supporting placement active.",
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

  // Check routes planned on start state that are blocked by a later state transition.
  if (props.routes && props.routes.length > 0) {
    for (const routeCheck of props.routes) {
      for (const tr of transitions) {
        if (tr.second <= routeCheck.startSecond + timeTol || tr.second >= routeCheck.endSecond - timeTol) continue;
        const afterChoices = tr.after[routeCheck.occKey];
        const beforeChoices = tr.before[routeCheck.occKey];
        if (!afterChoices || !beforeChoices) continue;
        const prevLayout = layoutCache.get(layoutKeyOf(routeCheck.occKey, beforeChoices));
        const nextLayout = layoutCache.get(layoutKeyOf(routeCheck.occKey, afterChoices));
        if (!prevLayout || !nextLayout) continue;
        const prevIds = new Set(prevLayout.placements.map((p) => p.id));
        const added = nextLayout.placements.filter((p) => !prevIds.has(p.id) && p.bounds !== null);
        for (const blocker of added) {
          if (routeSegmentHitsBounds(routeCheck.waypoints, blocker.bounds!)) {
            findings.push(
              axisFinding(
                staging.id,
                "missed",
                ["statements"],
                routeCheck.id,
                `Route "${routeCheck.id}" is blocked by "${blocker.path.join("/")}" after environment state change at ${tr.second} s.`,
                "Re-plan the route remainder from the state active at that instant.",
              ),
            );
            break;
          }
        }
      }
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
    for (const [occKey, choices] of Object.entries(active.choices)) {
      const cached = layoutCache.get(layoutKeyOf(occKey, choices));
      if (cached) activeLayouts.set(occKey, cached);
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

  export interface IProps {
    readonly staging: IAutoMovieStaging;
    readonly motion: IAutoMovieStagedMotion;
    readonly continues?: IAutoMovieStagedState | null;
    readonly readEnvironment: (
      id: string,
      scope?: readonly IAutoMovieCompilerOwner[],
    ) => IAutoMovieEnvironmentDeclaration | undefined;
    readonly compileEnvironment: (
      decl: IAutoMovieEnvironmentDeclaration,
    ) => IAutoMovieCompiledEnvironment | null;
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
   * Strictly before `from` (or `second === from && side === "before"`) returns the earlier state;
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
    path: `$.${segments.join(".")}`,
    segments,
    sources: [],
    iterations: [],
    value,
    expected: `Valid environment axis state in staging "${stagingId}"`,
    reason,
    fix,
  };
}
