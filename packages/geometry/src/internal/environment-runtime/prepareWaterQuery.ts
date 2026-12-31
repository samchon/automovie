import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieMedium,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import {
  type IMotionKeyFraction,
  MOTION_KEY_ZERO,
  addMotionKeyFractions,
  compareMotionKeyFractions,
  multiplyMotionKeyFractions,
  roundMotionKeyFraction,
  subtractMotionKeyFractions,
  toMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import { inPlanarRegion } from "../planar-region/inPlanarRegion";
import { inverse, preparePoint } from "../rigid-transforms/rigidTransform";
import { rotateVector } from "../rotation/quaternion";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { UnresolvedWaterDepth } from "./UnresolvedWaterDepth";
import { checkOpenRegionWaterLevels } from "./checkOpenRegionWaterLevels";
import { collisionIndex } from "./collisionIndex";
import { displacedWaterDepth } from "./displacedWaterDepth";
import { prepareWaterRegions } from "./prepareWaterRegions";
import { prepareWaterWaves } from "./prepareWaterWaves";
import { singleWaveDepth } from "./singleWaveDepth";
import { stationPathKey } from "./stationPathKey";
import { waterRouteCuts } from "./waterRouteCuts";

interface IPreparedWaterRecord {
  readonly ordinal: number;
  readonly bounds: IAutoMovieWorldBounds;
  readonly dependsOnLevel: boolean;
  readonly stillTop: number | undefined;
  /** The moving surface, `null` where its waves are unknown, and nothing for still water. */
  readonly field: () => prepareWaterWaves.IField | null | undefined;
  /** What the preparation of its waves told. */
  readonly told: readonly EnvironmentFault[];
  readonly base: (second: number) => number;
  readonly body: ICompiledWaterBody;
  readonly region: IEnvironmentRegionRecord | null;
  readonly routeCuts: ReturnType<typeof waterRouteCuts>;
  readonly toLocal: (p: IAutoMovieVector3) => IAutoMovieVector3;
  readonly worldFlow: IAutoMovieVector3;
}

/**
 * Prepare shared water surface, depth, flow, wet-line, route-wade, and underwater
 * camera medium queries once per water body (#8829).
 *
 * - Prepares the waves of a water by the caller's law at the first read of its
 *   surface, and once for all waters that share a statement.
 * - Keeps still surfaces square to gravity through each water's `levelAnchor`,
 *   including inside leaning or moving places (e.g. heeled corridor wet lines).
 * - Ends region water at its walls and reports open connected regions whose
 *   water levels differ without simulating flow between them.
 * - Uses lids for visibility and the actual route support height for wading.
 */
export function prepareWaterQuery(props: {
  readonly waters: readonly ICompiledWaterBody[];
  readonly regions?: readonly IEnvironmentRegionRecord[];
  readonly openPortals?: readonly {
    readonly fromSpaceId: string;
    readonly toSpaceId: string;
  }[];
  readonly covers?: readonly {
    readonly id: string;
    readonly bounds: IAutoMovieWorldBounds;
  }[];
  readonly levelOverrides?: ReadonlyMap<string, (second: number) => number>;
  /**
   * How stated waves run. Without it, water that has waves is told and stands at its rest level,
   * and its depth along a path stays unresolved.
   */
  readonly prepareWaves?: prepareWaterWaves.Law;
  readonly onWavesPrepared?: (waterId: string) => void;
}): prepareWaterQuery.IQuery {
  const faults: EnvironmentFault[] = [];
  const levels = props.openPortals?.length && props.regions?.length && props.waters.length > 1
    ? new Map<string, ICompiledWaterBody>()
    : undefined;
  const regionOf = prepareWaterRegions(props.regions ?? [], levels);

  const surfaces = new Map<object, ReturnType<prepareWaterWaves.Law>>();
  // Repeated members state the same waves, so one preparation serves them all.
  const prepareWaves = (body: ICompiledWaterBody): prepareWaterWaves.Law | undefined => {
    const law: prepareWaterWaves.Law | undefined = props.prepareWaves;
    return law && ((waves) => {
      let surface = surfaces.get(waves);
      if (surface === undefined) {
        surfaces.set(waves, surface = law(waves));
        props.onWavesPrepared?.(body.id);
      }
      return surface;
    });
  };
  const bounded: IPreparedWaterRecord[] = [];
  const unrestricted: IPreparedWaterRecord[] = [];
  // Reserve declared IDs first. A path alias must never capture another
  // pool's level edits or redirect a named water query.
  const byId = new Map<string, IPreparedWaterRecord | undefined>();
  for (const body of props.waters) byId.set(body.id, undefined);

  for (const body of props.waters) {
    const region = regionOf(body);
    const inv = inverse(region?.frame ?? body.frame);
    const toLocal = preparePoint(inv);
    const worldFlow: IAutoMovieVector3 = body.flow
      ? rotateVector(body.frame.rotation, body.flow)
      : { x: 0, y: 0, z: 0 };

    const { waves } = body;
    const told: EnvironmentFault[] = [];
    let prepared: prepareWaterWaves.IField | null | undefined;
    const field = (): prepareWaterWaves.IField | null | undefined => {
      if (waves !== undefined && prepared === undefined) {
        prepared = prepareWaterWaves({
          source: waves, frame: body.frame, law: prepareWaves(body),
          segments: [...body.path, "waves"], tell: (fault) => { told.push(fault); },
        });
        faults.push(...told);
      }
      return prepared;
    };
    // Waves that are not known leave the water at its rest level.
    const shift = (): number => field() ? waves!.level : 0;
    const path = stationPathKey(body.path);
    const alias = !byId.has(path);
    const override = props.levelOverrides?.get(body.id) ??
      (alias ? props.levelOverrides?.get(path) : undefined);
    const q = body.frame.rotation;
    const tilted: boolean = !!body.outline && (q.x !== 0 || q.z !== 0);
    const rec: IPreparedWaterRecord = {
      dependsOnLevel: !body.unbounded && (region !== null || tilted),
      stillTop: !override && waves === undefined ? body.restLevel : undefined,
      field,
      told,
      ordinal: bounded.length + unrestricted.length,
      bounds: region?.bounds ?? body.bounds,
      base: (second) => (override ? override(second) : body.restLevel) + shift(),
      body,
      region,
      routeCuts: waterRouteCuts(body, region, toLocal),
      toLocal,
      worldFlow,
    };
    // A tilted outline's local XZ depends on the varying world ordinate.
    if (body.unbounded || (!region && tilted))
      unrestricted.push(rec);
    else bounded.push(rec);
    byId.set(body.id, rec);
    if (alias) byId.set(path, rec);
  }

  // Report two open connected regions with differing water levels (no flow simulation).
  if (levels) {
    faults.push(...checkOpenRegionWaterLevels(props.waters, props.regions!, props.openPortals!, levels));
  }

  const search = bounded.length ? collisionIndex(bounded) : undefined;
  function* candidates(
    x: number, z: number, endX: number = x, endZ: number = z,
  ): Iterable<IPreparedWaterRecord> {
    const hits = search?.({
      min: { x: Math.min(x, endX), y: -Infinity, z: Math.min(z, endZ) },
      max: { x: Math.max(x, endX), y: Infinity, z: Math.max(z, endZ) },
    }) ?? [];
    let i: number = 0;
    for (const hit of hits) {
      while (i < unrestricted.length && unrestricted[i]!.ordinal < hit.ordinal)
        yield unrestricted[i++]!;
      yield hit;
    }
    while (i < unrestricted.length) yield unrestricted[i++]!;
  }

  const coverIndex =
    props.covers && props.covers.length > 0 ? collisionIndex(props.covers) : null;

  const isCoveredAt = (x: number, surfaceY: number, z: number): boolean => {
    if (!coverIndex) return false;
    const probe: IAutoMovieWorldBounds = {
      min: { x, y: surfaceY, z },
      max: { x, y: Infinity, z },
    };
    for (const cover of coverIndex(probe)) {
      if (cover.bounds.min.y >= surfaceY) return true;
    }
    return false;
  };

  const containsXZ = (
    rec: IPreparedWaterRecord,
    x: number,
    z: number,
    refY: number,
  ): boolean => {
    if (rec.body.unbounded) return true;
    if (rec.region) {
      const point = { x, y: refY, z };
      return rec.routeCuts(point, point, false).length !== 0;
    }
    if (rec.body.outline && rec.body.outline.length >= 3) {
      const local = rec.toLocal({ x, y: refY, z });
      return inPlanarRegion(
        { x: local.x, y: local.z },
        { outer: rec.body.outline, ...(rec.body.holes?.length && { holes: rec.body.holes }) },
      );
    }
    const b = rec.body.bounds;
    return (
      x >= b.min.x &&
      x <= b.max.x &&
      z >= b.min.z &&
      z <= b.max.z
    );
  };

  const evalLevel = (
    rec: IPreparedWaterRecord,
    x: number,
    z: number,
    second: number,
  ): number => {
    const base = rec.base(second);
    const field = rec.field();
    if (!field) return base;
    const u = x - field.x;
    const v = z - field.z;
    const height: number = field.read(field.dx * u + field.dz * v, field.dx * v - field.dz * u, second);
    const level: number = base + height;
    // What the sum rounds away, exactly. A level beyond binary64 leaves nothing to compare.
    const added: number = level - base;
    const lost: number = Math.abs((base - (level - added)) + (height - added));
    if (Math.abs(level) === Infinity || (lost !== 0 && lost > field.error()))
      throw new RangeError("The level of the water rounds away the height of its waves.");
    return level;
  };

  const surfaceAt = (
    x: number,
    z: number,
    second: number = 0,
    options?: { readonly waterId?: string; readonly bedY?: number },
  ): prepareWaterQuery.ISurfaceSample | null => {
    const named = options?.waterId === undefined ? undefined : byId.get(options.waterId);
    if (options?.waterId !== undefined && !named) return null;
    for (const rec of named ? [named] : candidates(x, z)) {
      const { dependsOnLevel } = rec;
      if (!dependsOnLevel && !containsXZ(rec, x, z, 0)) continue;
      const level: number = evalLevel(rec, x, z, second);
      if (dependsOnLevel && !containsXZ(rec, x, z, level)) continue;

      const { restLevel, bedDepth } = rec.body;
      // The declared bed stays at restLevel - bedDepth when the surface
      // moves. Avoid rounding a large world ordinate before subtraction.
      const depth = options?.bedY !== undefined ? Math.max(0, level - options.bedY) :
        bedDepth === null || level === restLevel ? bedDepth :
          Math.max(0, roundMotionKeyFraction(addMotionKeyFractions(
            toMotionKeyFraction(bedDepth),
            subtractMotionKeyFractions(toMotionKeyFraction(level), toMotionKeyFraction(restLevel)),
          )));
      const covered: boolean = isCoveredAt(x, level, z);
      return {
        waterId: rec.body.id,
        level,
        depth,
        flow: rec.worldFlow,
        covered,
        visible: !covered,
      };
    }
    return null;
  };

  const localWetLineY = (
    waterId: string,
    localX: number,
    localZ: number,
    placeFrame: IAutoMovieRigidTransform,
    second: number = 0,
  ): number | null => {
    const rec = byId.get(waterId);
    if (!rec) return null;
    // The still plane is horizontal even when the place and its local Y lean.
    const { x, y, z, w } = placeFrame.rotation;
    const yx: number = 2 * (x * y + w * z);
    const yy: number = 1 - 2 * x * x - 2 * z * z;
    const yz: number = 2 * (y * z - w * x);
    if (yy === 0) return null;
    const line: number = (rec.base(second) - placeFrame.position.y - yx * localX - yz * localZ) / yy;
    // A near-horizontal local Y can put the intersection beyond binary64.
    return Math.abs(line) === Infinity ? null : line;
  };

  const mediumAt = (
    cameraPoint: IAutoMovieVector3,
    second: number = 0,
  ): IAutoMovieMedium | null => {
    for (const rec of candidates(cameraPoint.x, cameraPoint.z)) {
      const medium = rec.body.medium;
      if (!medium) continue;
      const { bedDepth, restLevel } = rec.body;
      if (bedDepth !== null) {
        const bed = restLevel - bedDepth;
        if (cameraPoint.y < bed) continue;
        // Only equality with a rounded bed can disagree with the exact
        // half-space used to clip a crossing.
        if (cameraPoint.y === bed && compareMotionKeyFractions(
          toMotionKeyFraction(cameraPoint.y),
          subtractMotionKeyFractions(toMotionKeyFraction(restLevel), toMotionKeyFraction(bedDepth)),
        ) < 0) continue;
      }
      if (!containsXZ(rec, cameraPoint.x, cameraPoint.z, cameraPoint.y)) continue;
      if (cameraPoint.y < evalLevel(rec, cameraPoint.x, cameraPoint.z, second))
        return medium;
    }
    return null;
  };

  const fluidDepth = (
    section: IAutoMovieEnvironmentRouteGraph.ISection,
    _link: IAutoMovieEnvironmentRouteGraph.ILink,
    second: number = 0,
    tell?: (fault: EnvironmentFault) => void,
  ): number | null => {
    let deepest: number = 0;
    let unresolved: number = 0;
    function include(value: number | UnresolvedWaterDepth): void {
      if (typeof value === "number") deepest = Math.max(deepest, value);
      else {
        deepest = Math.max(deepest, value.lower);
        unresolved = Math.max(unresolved, value.upper);
      }
    }
    const levels = new Map<IPreparedWaterRecord, number>();
    const points = section.points;
    for (let i: number = 1; i < points.length; ++i) {
      const a = points[i - 1]!;
      const b = points[i]!;
      const lowest = Math.min(a.y, b.y);
      for (const rec of candidates(a.x, a.z, b.x, b.z)) {
        // A linear support never descends below its lower endpoint. A time
        // override or waves can raise the surface above the declared level.
        if (rec.stillTop !== undefined && lowest >= rec.stillTop) continue;
        const spans = rec.routeCuts(a, b);
        if (!spans.length) continue;
        const field = rec.field();
        let base = levels.get(rec);
        if (base === undefined) {
          base = rec.base(second);
          levels.set(rec, base);
          if (tell) rec.told.forEach(tell);
        }
        if (field === null) {
          unresolved = Infinity;
          continue;
        }
        // Lids affect visibility. Wading uses the actual support height.
        for (const [start, end] of spans)
          include(maximumDepth(start, end, base, field, second));
      }
    }
    if (unresolved > deepest) throw new UnresolvedWaterDepth(deepest, unresolved);
    return deepest > 0 ? deepest : null;
  };

  return {
    surfaceAt,
    localWetLineY,
    mediumAt,
    fluidDepth,
    get wavesPreparedCount(): number {
      return surfaces.size;
    },
    faults,
  };
}

/** Maximum above a linear bed on one wet interval of the prepared cosine field. */
function maximumDepth(
  a: ReturnType<IPreparedWaterRecord["routeCuts"]>[number][0],
  b: ReturnType<IPreparedWaterRecord["routeCuts"]>[number][1],
  base: number, field: prepareWaterWaves.IField | undefined, second: number,
): number | UnresolvedWaterDepth {
  const level = toMotionKeyFraction(base);
  const low = compareMotionKeyFractions(a.y, b.y) <= 0 ? a.y : b.y;
  const offset = subtractMotionKeyFractions(level, low);
  if (!field) return roundMotionKeyFraction(offset, 1);
  const { modes: waves, displaced } = field.bounds();
  if (!waves.length) return roundMotionKeyFraction(offset, 1);
  // Clip in the region frame, then evaluate in the water's own horizontal
  // axes. Keep the clipped endpoints exact through the change of frame.
  const local = (point: typeof a): typeof a => {
    const u = subtractMotionKeyFractions(point.x, toMotionKeyFraction(field.x));
    const v = subtractMotionKeyFractions(point.z, toMotionKeyFraction(field.z));
    const dx = toMotionKeyFraction(field.dx);
    const dz = toMotionKeyFraction(field.dz);
    return {
      x: addMotionKeyFractions(multiplyMotionKeyFractions(dx, u), multiplyMotionKeyFractions(dz, v)),
      z: subtractMotionKeyFractions(multiplyMotionKeyFractions(dx, v), multiplyMotionKeyFractions(dz, u)),
      y: point.y,
    };
  };
  a = local(a);
  b = local(b);
  if (displaced) return displacedWaterDepth(a, b, field, second, base);
  const phase = (w: prepareWaterWaves.IMode, p: typeof a): IMotionKeyFraction =>
    addMotionKeyFractions(
      addMotionKeyFractions(
        multiplyMotionKeyFractions(toMotionKeyFraction(w.kx), p.x),
        multiplyMotionKeyFractions(toMotionKeyFraction(w.kz), p.z),
      ),
      subtractMotionKeyFractions(
        toMotionKeyFraction(w.phase),
        multiplyMotionKeyFractions(toMotionKeyFraction(w.omega), toMotionKeyFraction(second)),
      ),
    );
  if (waves.length === 1) {
    const wave = waves[0]!;
    return singleWaveDepth(
      phase(wave, a), phase(wave, b),
      subtractMotionKeyFractions(level, a.y), subtractMotionKeyFractions(level, b.y),
      toMotionKeyFraction(wave.amplitude),
    );
  }
  let crest: IMotionKeyFraction = MOTION_KEY_ZERO;
  for (const { amplitude } of waves) crest = addMotionKeyFractions(crest, toMotionKeyFraction(amplitude));
  const ceiling: number = roundMotionKeyFraction(addMotionKeyFractions(offset, crest), 1);
  if (ceiling <= 0) return 0;
  const turn: number = 2 * Math.PI;
  const dy: number = roundMotionKeyFraction(subtractMotionKeyFractions(b.y, a.y));
  const initial: number = roundMotionKeyFraction(subtractMotionKeyFractions(level, a.y));
  const phases = waves.map((w) => ({ start: phase(w, a), end: phase(w, b), amplitude: w.amplitude }));
  if ((compareMotionKeyFractions(a.y, low) === 0 && phases.every((w) => w.start.numerator === 0n)) ||
      (compareMotionKeyFractions(b.y, low) === 0 && phases.every((w) => w.end.numerator === 0n)))
    return ceiling;
  // Bound each component on the same subinterval. Restrict refinement to
  // intervals that could still beat a measured depth.
  const modes = phases.map(({ start, end, amplitude }) => ({
    start: roundMotionKeyFraction(start),
    delta: roundMotionKeyFraction(subtractMotionKeyFractions(end, start)),
    amplitude,
  }));
  // A phase is rounded by a share of its own size, so far away or late the cosines stay
  // uncertain however finely the span is divided. The sum adds a rounding for each term.
  let size: number = Math.abs(initial) + Math.abs(dy);
  let farthest: number = 0;
  let error: number = 0;
  for (const { start, delta, amplitude } of modes) {
    const travel: number = Math.abs(start) + Math.abs(delta);
    farthest = Math.max(farthest, travel);
    size += amplitude;
    error += amplitude * Math.min(2, 4 * Number.EPSILON * (1 + travel));
  }
  // Coordinates beyond binary64 round to infinity, whose sums and cosines are undefined.
  if (size + farthest === Infinity)
    return new UnresolvedWaterDepth(
      Math.max(0, roundMotionKeyFraction(subtractMotionKeyFractions(offset, crest), -1)), ceiling,
    );
  // Doubling covers the rounding of this bound itself.
  error = 2 * (error + (modes.length + 4) * (Number.EPSILON * size + Number.MIN_VALUE));
  const depth = (u: number): number => {
    let value: number = initial - u * dy;
    for (const m of modes) value += m.amplitude * cosBinary64(m.start + u * m.delta);
    return value;
  };
  const startDepth: number = depth(0);
  const endDepth: number = depth(1);
  let best: number = Math.max(startDepth, endDepth);
  // The chord error of each cosine on a span h is at most A * (h * delta)^2 / 8.
  // Cap each mode's half-cycle allowance at the binary64 significand
  // length. A counter proportional to an unbounded phase can stop decrementing.
  let curvature: number = 0;
  let budget: number = 0;
  for (const m of modes) {
    curvature += Math.abs(m.amplitude) * m.delta * m.delta;
    budget += 2 * 53 * Math.min(53, Math.max(1, Math.ceil(Math.abs(m.delta) / Math.PI)));
  }
  const pending: number[] = [0, 1, startDepth, endDepth];
  let highest: number = best;
  // Dividing a span further tells nothing once its bound lies within the rounding of a measured
  // depth, or proves the span dry.
  const settled = (bound: number): boolean => {
    if (bound > Math.max(best + error, -error)) return false;
    highest = Math.max(highest, bound);
    return true;
  };
  while (pending.length) {
    const right: number = pending.pop()!;
    const left: number = pending.pop()!;
    const hi: number = pending.pop()!;
    const lo: number = pending.pop()!;
    let top: number = initial;
    for (const m of modes) {
      const x: number = m.start + lo * m.delta;
      const y: number = m.start + hi * m.delta;
      const crest: boolean = Math.ceil(Math.min(x, y) / turn) <= Math.floor(Math.max(x, y) / turn);
      top += m.amplitude * (crest ? 1 : Math.max(cosBinary64(x), cosBinary64(y)));
    }
    const span: number = hi - lo;
    const bound: number = Math.min(
      top - (dy >= 0 ? lo : hi) * dy,
      Math.max(left, right) + curvature * span * span / 8,
    );
    if (settled(bound)) continue;
    const mid: number = (lo + hi) / 2;
    const middle: number = depth(mid);
    best = Math.max(best, middle);
    if (settled(bound)) continue;
    if (mid === lo || mid === hi || --budget <= 0)
      highest = Math.max(highest, bound);
    else pending.push(lo, mid, left, middle, mid, hi, middle, right);
  }
  const upper: number = Math.min(ceiling, Math.max(highest, best) + error);
  if (upper <= 0) return 0;
  const lower: number = Math.max(0, best - error);
  return upper > lower ? new UnresolvedWaterDepth(lower, upper) : upper;
}

export namespace prepareWaterQuery {
  /** One water sample shared across ground, wading routes, buoyancy, and camera media. */
  export interface ISurfaceSample {
    readonly waterId: string;
    /** World surface elevation at `(x, z, second)` in metres. */
    readonly level: number;
    /** Water depth in metres, or `null` when bed is unstated. */
    readonly depth: number | null;
    /** Steady world-space flow velocity in m/s. */
    readonly flow: IAutoMovieVector3;
    /** True when a floor or lid covers the water at this point. */
    readonly covered: boolean;
    /** False when covered (hidden from route and sight while level stays intact). */
    readonly visible: boolean;
  }

  /** Prepared water query shared by ground, routes, physics buoyancy, and film views. */
  export interface IQuery {
    /**
     * Water at a plan point, or `null` where there is none.
     *
     * @throws {RangeError} When the waves lie too far, too late or on too great a level for
     *   binary64 to resolve their height.
     */
    readonly surfaceAt: (
      x: number,
      z: number,
      second?: number,
      options?: { readonly waterId?: string; readonly bedY?: number },
    ) => ISurfaceSample | null;
    /** Local Y coordinate of the gravity-horizontal water plane in a leaning/moving place frame. */
    readonly localWetLineY: (
      waterId: string,
      localX: number,
      localZ: number,
      placeFrame: IAutoMovieRigidTransform,
      second?: number,
    ) => number | null;
    /**
     * Participating medium when a camera lies below the water surface, else `null`.
     *
     * @throws {RangeError} When the waves lie too far, too late or on too great a level for
     *   binary64 to resolve their height.
     */
    readonly mediumAt: (
      cameraPoint: IAutoMovieVector3,
      second?: number,
    ) => IAutoMovieMedium | null;
    /**
     * Route link fluid-depth callback directly compatible with `planLinkRoute`. What the waves
     * of the waters on the way tell is passed to `tell`.
     */
    readonly fluidDepth: (
      section: IAutoMovieEnvironmentRouteGraph.ISection,
      link: IAutoMovieEnvironmentRouteGraph.ILink,
      second?: number,
      tell?: (fault: EnvironmentFault) => void,
    ) => number | null;
    /** Number of wave statements prepared so far. */
    readonly wavesPreparedCount: number;
    /**
     * Connected open regions whose water levels differ, then what the waves of each water told
     * when it was first read. A water that nobody read has told nothing yet.
     */
    readonly faults: readonly EnvironmentFault[];
  }
}
