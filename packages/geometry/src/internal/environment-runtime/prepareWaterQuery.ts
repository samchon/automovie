import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
  IAutoMovieMedium,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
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
import { EnvironmentFault } from "./EnvironmentFault";
import type { ICompiledWaterBody } from "./ICompiledWaterBody";
import type { IEnvironmentRegionRecord } from "./IEnvironmentRegionRecord";
import { UnresolvedWaterDepth } from "./UnresolvedWaterDepth";
import { collisionIndex } from "./collisionIndex";
import { singleWaveDepth } from "./singleWaveDepth";
import { waterRouteCuts } from "./waterRouteCuts";

const GRAVITY: number = 9.80665;

interface IPreparedWaveComponent {
  readonly kx: number;
  readonly kz: number;
  readonly omega: number;
  readonly amplitude: number;
  readonly phase: number;
}

interface IPreparedWaterRecord {
  readonly ordinal: number;
  readonly bounds: IAutoMovieWorldBounds;
  readonly dependsOnLevel: boolean;
  readonly stillTop: number | undefined;
  /** Undefined for vertical waves, null when no displaced-surface bound is available. */
  readonly excursion: IMotionKeyFraction | null | undefined;
  readonly base: (second: number) => number;
  readonly body: ICompiledWaterBody;
  readonly region: IEnvironmentRegionRecord | null;
  readonly routeCuts: ReturnType<typeof waterRouteCuts>;
  readonly toLocal: (p: IAutoMovieVector3) => IAutoMovieVector3;
  readonly worldFlow: IAutoMovieVector3;
  readonly waves: readonly IPreparedWaveComponent[];
}

/**
 * Prepare shared water surface, depth, flow, wet-line, route-wade, and underwater
 * camera medium queries once per water body (#8829).
 *
 * - Prepares wave components exactly ONCE per water body (zero per-frame rebuild,
 *   zero fluid simulation for declared levels).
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
  readonly onWavesPrepared?: (waterId: string) => void;
}): prepareWaterQuery.IQuery {
  const faults: EnvironmentFault[] = [];
  const regionBySpace = new Map<string, IEnvironmentRegionRecord>();
  const regionByPath = new Map<string, IEnvironmentRegionRecord>();
  for (const r of props.regions ?? []) {
    regionBySpace.set(r.spaceId, r);
    regionByPath.set(r.path.join("/"), r);
  }

  let wavesPreparedCount: number = 0;
  const bounded: IPreparedWaterRecord[] = [];
  const unrestricted: IPreparedWaterRecord[] = [];
  const byId = new Map<string, IPreparedWaterRecord>();
  const byRegionSpace = new Map<string, IPreparedWaterRecord>();

  for (const body of props.waters) {
    const region = body.regionSpaceId
      ? (regionBySpace.get(body.regionSpaceId) ?? regionByPath.get(body.regionSpaceId) ?? null)
      : null;
    const inv = inverse(region?.frame ?? body.frame);
    const toLocal = preparePoint(inv);
    const worldFlow: IAutoMovieVector3 = body.flow
      ? rotateVector(body.frame.rotation, body.flow)
      : { x: 0, y: 0, z: 0 };

    const { waves, excursion } = body.waves
      ? prepareWavesOnce(body.waves, () => {
          ++wavesPreparedCount;
          props.onWavesPrepared?.(body.id);
        })
      : { waves: [], excursion: undefined };

    const path: string = body.path.join("/");
    const override = props.levelOverrides?.get(body.id) ?? props.levelOverrides?.get(path);
    const q = body.frame.rotation;
    const tilted: boolean = !!body.outline && (q.x !== 0 || q.z !== 0);
    const rec: IPreparedWaterRecord = {
      dependsOnLevel: !body.unbounded && (region !== null || tilted),
      stillTop: !override && !waves.length && excursion === undefined ? body.restLevel : undefined,
      excursion,
      ordinal: bounded.length + unrestricted.length,
      bounds: region?.bounds ?? body.bounds,
      base: override ?? (() => body.restLevel),
      body,
      region,
      routeCuts: waterRouteCuts(body, region, toLocal),
      toLocal,
      worldFlow,
      waves,
    };
    // A tilted outline's local XZ depends on the varying world ordinate.
    if (body.unbounded || (!region && tilted))
      unrestricted.push(rec);
    else bounded.push(rec);
    byId.set(body.id, rec);
    byId.set(path, rec);
    if (region) byRegionSpace.set(region.spaceId, rec);
  }

  // Report two open connected regions with differing water levels (no flow simulation).
  for (const portal of props.openPortals ?? []) {
    const wA = byRegionSpace.get(portal.fromSpaceId);
    const wB = byRegionSpace.get(portal.toSpaceId);
    if (!wA || !wB) continue;
    const diff: number = Math.abs(wA.body.restLevel - wB.body.restLevel);
    if (diff > 0) {
      faults.push(
        new EnvironmentFault(
          ["waters", wA.body.id],
          `Open regions "${portal.fromSpaceId}" (${wA.body.restLevel} m) and "${portal.toSpaceId}" (${wB.body.restLevel} m) have water levels differing by ${diff} m`,
          undefined,
          undefined,
          diff,
        ),
      );
    }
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
    let level: number = rec.base(second);
    for (const w of rec.waves) {
      const phase: number = w.kx * x + w.kz * z - w.omega * second + w.phase;
      level += w.amplitude * cosBinary64(phase);
    }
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
        // The point reader's swell and vertical cosines cannot certify a
        // Phillips spectrum or the inverse of a horizontally displaced wave.
        // Keep looking for a definite violation from another water body.
        if (rec.excursion === null) {
          unresolved = Infinity;
          continue;
        }
        let base = levels.get(rec);
        if (base === undefined) {
          base = rec.base(second);
          levels.set(rec, base);
        }
        // Lids affect visibility. Wading uses the actual support height.
        for (const [start, end] of spans)
          include(maximumDepth(start, end, base, rec.waves, second, rec.excursion));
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
    wavesPreparedCount,
    faults,
  };
}

/** Maximum above a linear bed on one wet interval of the prepared cosine field. */
function maximumDepth(
  a: ReturnType<IPreparedWaterRecord["routeCuts"]>[number][0],
  b: ReturnType<IPreparedWaterRecord["routeCuts"]>[number][1],
  base: number, waves: readonly IPreparedWaveComponent[], second: number,
  excursion: IMotionKeyFraction | undefined,
): number | UnresolvedWaterDepth {
  const level = toMotionKeyFraction(base);
  const low = compareMotionKeyFractions(a.y, b.y) <= 0 ? a.y : b.y;
  const offset = subtractMotionKeyFractions(level, low);
  if (excursion !== undefined) {
    // The lowest support supplies a lower witness even at a trough. No
    // other point can exceed the depth of a crest at that same support.
    const upper = roundMotionKeyFraction(addMotionKeyFractions(offset, excursion), 1);
    if (upper <= 0) return 0;
    const lower = roundMotionKeyFraction(subtractMotionKeyFractions(offset, excursion), -1);
    return new UnresolvedWaterDepth(Math.max(0, lower), upper);
  }
  if (!waves.length) return roundMotionKeyFraction(offset, 1);
  const phase = (w: IPreparedWaveComponent, p: typeof a): IMotionKeyFraction =>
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
  const turn: number = 2 * Math.PI;
  const dy: number = roundMotionKeyFraction(subtractMotionKeyFractions(b.y, a.y));
  const initial: number = roundMotionKeyFraction(subtractMotionKeyFractions(level, a.y));
  const phases = waves.map((w) => ({ start: phase(w, a), end: phase(w, b), amplitude: w.amplitude }));
  if ((compareMotionKeyFractions(a.y, low) === 0 && phases.every((w) => w.start.numerator === 0n)) ||
      (compareMotionKeyFractions(b.y, low) === 0 && phases.every((w) => w.end.numerator === 0n))) {
    let peak = offset;
    for (const wave of waves) peak = addMotionKeyFractions(peak, toMotionKeyFraction(wave.amplitude));
    return roundMotionKeyFraction(peak, 1);
  }
  // Bound each component on the same subinterval. Restrict refinement to
  // intervals that could still beat a measured depth.
  const modes = phases.map(({ start, end, amplitude }) => ({
    start: roundMotionKeyFraction(start),
    delta: roundMotionKeyFraction(subtractMotionKeyFractions(end, start)),
    amplitude,
  }));
  const depth = (u: number): number => {
    let value: number = initial - u * dy;
    for (const m of modes) value += m.amplitude * cosBinary64(m.start + u * m.delta);
    return value;
  };
  const startDepth: number = depth(0);
  const endDepth: number = depth(1);
  let best: number = Math.max(0, startDepth, endDepth);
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
  let upper: number = best;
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
    if (bound <= best) continue;
    const mid: number = (lo + hi) / 2;
    const middle: number = depth(mid);
    best = Math.max(best, middle);
    if (bound <= best) continue;
    if (mid === lo || mid === hi || --budget <= 0)
      upper = Math.max(upper, bound);
    else pending.push(lo, mid, left, middle, mid, hi, middle, right);
  }
  return upper > best ? new UnresolvedWaterDepth(best, upper) : best;
}

function prepareWavesOnce(
  waves: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
  onPrepared: () => void,
): Pick<IPreparedWaterRecord, "waves" | "excursion"> {
  onPrepared();
  if (waves.type === "gerstner") {
    // Horizontal displacement changes which phase is sampled, but never
    // the stated amplitude bound. Use it only with a shared rest plane.
    let excursion: IMotionKeyFraction | null | undefined;
    if (waves.waves.some((wave) => wave.steepness !== 0))
      excursion = waves.level === 0 ? MOTION_KEY_ZERO : null;
    const out: IPreparedWaveComponent[] = [];
    const unmatched = new Map<string, number[]>();
    const cancelled = new Set<number>();
    for (const c of waves.waves) {
      // Compute the global bound before any phase cancellation in the
      // point reader. Both readers share this one pass over amplitudes.
      const amplitude = c.amplitude;
      if (excursion)
        excursion = addMotionKeyFractions(excursion, toMotionKeyFraction(Math.abs(amplitude)));
      if (c.length > 0) {
        const k: number = (2 * Math.PI) / c.length;
        const dirLen: number = hypotBinary64(c.direction.x, c.direction.z);
        if (dirLen === 0) continue;
        const dx: number = c.direction.x / dirLen;
        const dz: number = c.direction.z / dirLen;
        const omega: number = Math.sqrt(GRAVITY * k);
        const degrees: number = c.phase ?? 0;
        if (waves.waves.length > 1) {
          // Only cancel exact opposites in the authored angle unit. Check
          // reversibility so rounding a nearby phase cannot erase a residual.
          const key = (angle: number): string => [k * dx, k * dz, omega, amplitude, angle].join("/");
          const opposite = (turn: number): number | undefined =>
            degrees + turn - turn === degrees && degrees + turn - degrees === turn
              ? unmatched.get(key(degrees + turn))?.pop() : undefined;
          const prior = opposite(180) ?? opposite(-180);
          if (prior !== undefined) {
            cancelled.add(prior);
            continue;
          }
          const name = key(degrees);
          const bucket = unmatched.get(name);
          if (bucket) bucket.push(out.length);
          else unmatched.set(name, [out.length]);
        }
        out.push({
          kx: k * dx,
          kz: k * dz,
          omega,
          amplitude,
          phase: (degrees * Math.PI) / 180,
        });
      }
    }
    return { waves: cancelled.size ? out.filter((_, i) => !cancelled.has(i)) : out, excursion };
  }
  // Sea spectrum (`type === "sea"`): deterministic single-component swell approximation prepared once.
  const windLen: number = hypotBinary64(waves.wind.x, waves.wind.z);
  const dx: number = windLen > 0 ? waves.wind.x / windLen : 1;
  const dz: number = windLen > 0 ? waves.wind.z / windLen : 0;
  const wavelength: number = Math.max(1, (windLen * windLen) / GRAVITY);
  const k: number = (2 * Math.PI) / wavelength;
  const omega: number = Math.sqrt(GRAVITY * k);
  const amplitude: number = Math.max(0.05, 0.02 * windLen * (waves.choppiness ?? 1));
  // A single swell does not bound the modes of the packed sea spectrum.
  return { waves: [{ kx: k * dx, kz: k * dz, omega, amplitude, phase: 0 }], excursion: null };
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
    /** Participating medium when a camera lies below the water surface, else `null`. */
    readonly mediumAt: (
      cameraPoint: IAutoMovieVector3,
      second?: number,
    ) => IAutoMovieMedium | null;
    /** Route link fluid-depth callback directly compatible with `planLinkRoute`. */
    readonly fluidDepth: (
      section: IAutoMovieEnvironmentRouteGraph.ISection,
      link: IAutoMovieEnvironmentRouteGraph.ILink,
      second?: number,
    ) => number | null;
    /** Number of water bodies whose waves were prepared once during query construction. */
    readonly wavesPreparedCount: number;
    /** Ordered faults (e.g., differing water levels across connected open regions). */
    readonly faults: readonly EnvironmentFault[];
  }
}
