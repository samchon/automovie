import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieFilmView,
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { IFilmResult } from "../binding/IFilmResult";
import type { IFindings } from "../diagnostics/IFindings";
import { conclude } from "../diagnostics/conclude";
import { filmFinding } from "../diagnostics/filmFinding";
import { gather } from "../diagnostics/gather";
import { refuse } from "../diagnostics/refuse";
import type { ICameraSample } from "./ICameraSample";
import type { IKeySegment } from "./IKeySegment";
import type { IPairGate } from "./IPairGate";
import type { IPlacement } from "./IPlacement";
import type { ISingleGate } from "./ISingleGate";
import type { frameInputs } from "./frameInputs";
import type { placeCamera } from "./placeCamera";
import { placementInput } from "./placementInput";
import { placementKeys } from "./placementKeys";
import type { placementStations } from "./placementStations";
import { prepareBlendAround } from "./prepareBlendAround";
import { prepareKeyTrack } from "./prepareKeyTrack";
import { preparePair } from "./preparePair";
import { prepareSingle } from "./prepareSingle";
import { regionCentre } from "./regionCentre";
import { regionPoints } from "./regionPoints";

/**
 * Bind the placement of a shot, so that each frame only evaluates it.
 *
 * Keys that make no way hold the camera at the first of them, and a key without a
 * place takes that of the nearest key before it, or else after it. Null remains
 * where no key has a place.
 *
 * The returned reader also provides `forProjection(gate)` so animated-lens shots
 * rebind only projection-dependent framing gates without rebuilding tracks or
 * re-validating static regions.
 */
export function preparePlacement(
  placement: IBinding["shot"]["placement"],
  inputs: ReturnType<typeof frameInputs>,
  projection: IAutoMovieFilmView.IProjection,
  origin: number,
  interval: readonly [number, number],
): IFilmResult<IPlacementReader, IPlacementReader | null> {
  type IComposition =
    | { readonly type: "single"; readonly region: string; readonly gate: ISingleGate }
    | { readonly type: "pair"; readonly regions: readonly [string, string]; readonly gate: IPairGate };
  type IRegions = (region: string) => IAutoMovieVector3[] | null;
  type IStation = ReturnType<typeof placementStations>[number];
  type IRead = (
    sample: ICameraSample,
    parents: ReadonlyMap<object, IAutoMovieRigidTransform>,
    place: typeof placeCamera,
    regions: IRegions,
    activeProjection: IAutoMovieFilmView.IProjection,
  ) => IAutoMovieResolvedCamera | null;

  function checkRegions(
    goal: Extract<IStation, { type: "single" | "pair" }>,
    path: readonly (string | number)[],
  ): IFilmResult<true> {
    for (
      const [i, region] of
      (goal.type === "pair" ? goal.regions : [goal.region]).entries()
    )
      if (!inputs.regions.has(region))
        return refuse("film.frame", "framing", [...path, ...(goal.type === "pair" ? ["regions", i] : ["region"])], region,
          "A declared subject region", "The selected region is absent.", "Select a region declared on this shot.");
    return { success: true, value: true };
  }

  function compositionForGate(
    goal: Extract<IStation, { type: "single" | "pair" }>,
    gateProjection: IAutoMovieFilmView.IProjection,
  ): IComposition | null {
    if (goal.type === "pair") {
      const pair: IPairGate | null = preparePair(gateProjection, goal);
      return pair ? { type: "pair", regions: goal.regions, gate: pair } : null;
    }
    const single: ISingleGate | null = prepareSingle(gateProjection, goal);
    return single
      ? { type: "single", region: goal.region, gate: single }
      : null;
  }

  function composition(
    goal: Extract<IStation, { type: "single" | "pair" }>,
    path: readonly (string | number)[],
  ): IFilmResult<IComposition> {
    const valid: IFilmResult<true> = checkRegions(goal, path);
    if (!valid.success) return valid;
    const fit: IComposition | null = compositionForGate(goal, projection);
    if (fit) return { success: true, value: fit };
    if (goal.type === "pair")
      return refuse("film.frame", "framing", path, { points: goal.points, theta: goal.theta },
        "Two distinct picture points and an angle on the arc between the regions",
        "No camera shows the regions at these points from this angle.",
        "Separate the points inside the picture, and keep theta above 0 and below twice (pi minus the angle between their rays).");
    return refuse(
      "film.frame",
      "framing",
      path,
      goal.region,
      "A bearing and ordered vertical edges",
      "The bearing or screen target cannot define a camera frame.",
      "Choose a bearing off the up guide, a target inside the picture and a top edge above the bottom edge.",
    );
  }

  function regionsAt(sample: ICameraSample): IRegions {
    const read: Map<string, IAutoMovieVector3[] | null> = new Map();
    return (region: string): IAutoMovieVector3[] | null => {
      if (!read.has(region))
        read.set(region, regionPoints(inputs, sample, region));
      return read.get(region)!;
    };
  }

  function readComposition(
    fit: IComposition,
    regions: IRegions,
    place: typeof placeCamera,
    activeProjection: IAutoMovieFilmView.IProjection,
  ): IAutoMovieResolvedCamera | null {
    if (fit.type === "single") {
      const points: IAutoMovieVector3[] | null = regions(fit.region);
      return points &&
        place({ type: "single", gate: fit.gate, projection: activeProjection, points });
    }
    const first: IAutoMovieVector3[] | null = regions(fit.regions[0]);
    const second: IAutoMovieVector3[] | null = regions(fit.regions[1]);
    return first &&
      second &&
      place({ type: "pair", gate: fit.gate, projection: activeProjection, points: [first, second] });
  }

  function makeNonGateRead(
    goal: Exclude<IStation, { type: "single" | "pair" }>,
  ): IRead {
    return (sample, parents, place, _regions, activeProjection) => {
      const key: IPlacement | null = placementInput(
        goal,
        inputs,
        sample,
        activeProjection,
        parents.get(goal) ?? null,
      );
      return key && place(key);
    };
  }

  function makeCompositionRead(fit: IComposition): IRead {
    return (_sample, _parents, place, regions, activeProjection) =>
      readComposition(fit, regions, place, activeProjection);
  }

  /** Bind one placement. It follows its regions and its parent at each read. */
  function station(
    goal: IStation,
    path: readonly (string | number)[],
  ): IFilmResult<IRead> {
    if (goal.type === "single" || goal.type === "pair") {
      const fit: IFilmResult<IComposition> = composition(goal, path);
      if (!fit.success) return fit;
      return { success: true, value: makeCompositionRead(fit.value) };
    }
    return { success: true, value: makeNonGateRead(goal) };
  }

  const found: IFindings = { errors: [], warnings: [] };

  /** One station for the whole shot. */
  function rest(
    goal: IStation,
    path: readonly (string | number)[],
  ): IFilmResult<IPlacementReader, IPlacementReader | null> {
    const only: IRead | null = gather(found, station(goal, path));
    if (!only) return conclude<IPlacementReader | null>(null, found);
    function bindRest(
      activeProjection: IAutoMovieFilmView.IProjection,
      activeRead: IRead,
    ): IPlacementReader {
      const reader: IPlacementReader = Object.assign(
        (
          sample: ICameraSample,
          parents: ReadonlyMap<object, IAutoMovieRigidTransform>,
          place: typeof placeCamera,
        ): IAutoMovieResolvedCamera | null =>
          activeRead(sample, parents, place, regionsAt(sample), activeProjection),
        {
          forProjection(
            nextProjection: IAutoMovieFilmView.IProjection,
          ): IPlacementReader | null {
            if (nextProjection === activeProjection) return reader;
            if (goal.type === "single" || goal.type === "pair") {
              const fit: IComposition | null = compositionForGate(
                goal,
                nextProjection,
              );
              return fit
                ? bindRest(nextProjection, makeCompositionRead(fit))
                : null;
            }
            return bindRest(nextProjection, activeRead);
          },
        },
      );
      return reader;
    }
    return conclude<IPlacementReader | null>(bindRest(projection, only), found);
  }

  if (placement.type !== "move" && placement.type !== "keys")
    return rest(placement, ["placement"]);

  const keys: ReturnType<typeof placementKeys> = placementKeys(
    placement,
    origin,
  );
  const track: ReturnType<typeof prepareKeyTrack> = prepareKeyTrack(keys);
  if (!track || keys.some(({ declared }): boolean => declared < 0)) {
    found.errors.push(filmFinding("film.frame", "framing", ["placement"], keys.map((
      { declared },
    ): number => declared),
      "Increasing shot seconds and an easing inside its square",
      "The keys do not span distinct film instants, or an easing leaves the range from 0 to 1. The camera stays at the first key.",
      "Choose nonnegative increasing seconds and control points from 0 to 1."));
    return keys[0]
      ? rest(keys[0].goal, keys[0].path)
      : conclude<IPlacementReader | null>(null, found);
  }
  // A composition is needed only where the read interval meets one of its two sides.
  const needed: readonly boolean[] = keys.map((_, i): boolean =>
    (i === keys.length - 1 || interval[0] < keys[i + 1]!.seconds) && (i === 0 || interval[1] > keys[i - 1]!.seconds));
  const regionValid: boolean[] = new Array<boolean>(keys.length).fill(false);
  const nonGateReads: (IRead | null)[] = new Array<IRead | null>(keys.length).fill(
    null,
  );
  let hasGateStation: boolean = false;
  let hasNonGateStation: boolean = false;
  const own: (IRead | null)[] = keys.map(({ goal, path }, i) => {
    if (!needed[i]) return null;
    if (goal.type === "single" || goal.type === "pair") {
      const valid: IFilmResult<true> = checkRegions(goal, path);
      if (!valid.success) {
        gather(found, valid);
        return null;
      }
      regionValid[i] = true;
      hasGateStation = true;
      return gather(found, station(goal, path));
    }
    const nonGate: IRead = makeNonGateRead(goal);
    nonGateReads[i] = nonGate;
    hasNonGateStation = true;
    return nonGate;
  });

  function resolveFallbacks(
    activeOwn: readonly (IRead | null)[],
  ): readonly (IRead | null)[] {
    return activeOwn.map((entry, i) => {
      if (!needed[i]) return null;
      if (entry !== null) return entry;
      for (let j: number = i - 1; j >= 0; --j)
        if (activeOwn[j] !== null) return activeOwn[j]!;
      for (let j: number = i + 1; j < activeOwn.length; ++j)
        if (activeOwn[j] !== null) return activeOwn[j]!;
      return null;
    });
  }

  if (own.every((entry): boolean => entry === null))
    return conclude<IPlacementReader | null>(null, found);
  const initialReads: readonly (IRead | null)[] = resolveFallbacks(own);
  const initialReadAt = (index: number): IRead | null =>
    initialReads[index] ?? null;
  const arounds: readonly (string | null)[] = keys.map((
    { around, aroundPath },
    i,
  ): string | null => {
    if (around === undefined || i === keys.length - 1) return null;
    if (interval[0] >= keys[i + 1]!.seconds || interval[1] <= keys[i]!.seconds)
      return null;
    if (!inputs.regions.has(around)) {
      found.errors.push(filmFinding(
        "film.frame",
        "framing",
        aroundPath!,
        around,
        "A declared subject region",
        "The selected region is absent. The camera blends directly between the two placements.",
        "Select a region declared on this shot.",
      ));
      return null;
    }
    return around;
  });

  function bindTrack(
    activeProjection: IAutoMovieFilmView.IProjection,
    readAt: (index: number) => IRead | null,
  ): IPlacementReader {
    const cachedAround: (ICachedAround | undefined)[] = new Array<
      ICachedAround | undefined
    >(keys.length);
    const cachedSlerp: (ICachedSlerp | undefined)[] = new Array<
      ICachedSlerp | undefined
    >(keys.length);
    const reader: IPlacementReader = Object.assign(
      (
        sample: ICameraSample,
        parents: ReadonlyMap<object, IAutoMovieRigidTransform>,
        place: typeof placeCamera,
      ): IAutoMovieResolvedCamera | null => {
        const regions: IRegions = regionsAt(sample);
        const { from, to, share }: IKeySegment = track!(sample.filmSecond, sample.side);
        const left: IAutoMovieResolvedCamera | null =
          readAt(from)?.(sample, parents, place, regions, activeProjection) ?? null;
        if (from === to || !left) return left;
        const right: IAutoMovieResolvedCamera | null =
          readAt(to)?.(sample, parents, place, regions, activeProjection) ?? null;
        if (!right) return null;
        const around: string | null = arounds[from] ?? null;
        if (around !== null) {
          const points: IAutoMovieVector3[] | null = regions(around);
          const centre: IAutoMovieVector3 | null = points && regionCentre(points);
          if (!centre) return null;
          const lpx: number = left.position.x;
          const lpy: number = left.position.y;
          const lpz: number = left.position.z;
          const lrx: number = left.rotation.x;
          const lry: number = left.rotation.y;
          const lrz: number = left.rotation.z;
          const lrw: number = left.rotation.w;
          const rpx: number = right.position.x;
          const rpy: number = right.position.y;
          const rpz: number = right.position.z;
          const rrx: number = right.rotation.x;
          const rry: number = right.rotation.y;
          const rrz: number = right.rotation.z;
          const rrw: number = right.rotation.w;
          const cx: number = centre.x;
          const cy: number = centre.y;
          const cz: number = centre.z;
          let entry: ICachedAround | undefined = cachedAround[from];
          if (
            entry === undefined ||
            !Object.is(entry.lpx, lpx) ||
            !Object.is(entry.lpy, lpy) ||
            !Object.is(entry.lpz, lpz) ||
            !Object.is(entry.lrx, lrx) ||
            !Object.is(entry.lry, lry) ||
            !Object.is(entry.lrz, lrz) ||
            !Object.is(entry.lrw, lrw) ||
            !Object.is(entry.rpx, rpx) ||
            !Object.is(entry.rpy, rpy) ||
            !Object.is(entry.rpz, rpz) ||
            !Object.is(entry.rrx, rrx) ||
            !Object.is(entry.rry, rry) ||
            !Object.is(entry.rrz, rrz) ||
            !Object.is(entry.rrw, rrw) ||
            !Object.is(entry.cx, cx) ||
            !Object.is(entry.cy, cy) ||
            !Object.is(entry.cz, cz)
          ) {
            entry = {
              lpx,
              lpy,
              lpz,
              lrx,
              lry,
              lrz,
              lrw,
              rpx,
              rpy,
              rpz,
              rrx,
              rry,
              rrz,
              rrw,
              cx,
              cy,
              cz,
              blend: prepareBlendAround(left, right, centre),
            };
            cachedAround[from] = entry;
          }
          return entry.blend ? entry.blend(share) : null;
        }
        const position: IAutoMovieVector3 = {
          x: left.position.x + (right.position.x - left.position.x) * share,
          y: left.position.y + (right.position.y - left.position.y) * share,
          z: left.position.z + (right.position.z - left.position.z) * share,
        };
        // Own-arithmetic overflow check on interpolated camera position.
        if (
          Math.abs(position.x) === Infinity ||
          Math.abs(position.y) === Infinity ||
          Math.abs(position.z) === Infinity
        )
          return null;
        const lrx: number = left.rotation.x;
        const lry: number = left.rotation.y;
        const lrz: number = left.rotation.z;
        const lrw: number = left.rotation.w;
        const rrx: number = right.rotation.x;
        const rry: number = right.rotation.y;
        const rrz: number = right.rotation.z;
        const rrw: number = right.rotation.w;
        let slerpEntry: ICachedSlerp | undefined = cachedSlerp[from];
        if (
          slerpEntry === undefined ||
          !Object.is(slerpEntry.lrx, lrx) ||
          !Object.is(slerpEntry.lry, lry) ||
          !Object.is(slerpEntry.lrz, lrz) ||
          !Object.is(slerpEntry.lrw, lrw) ||
          !Object.is(slerpEntry.rrx, rrx) ||
          !Object.is(slerpEntry.rry, rry) ||
          !Object.is(slerpEntry.rrz, rrz) ||
          !Object.is(slerpEntry.rrw, rrw)
        ) {
          slerpEntry = prepareCachedSlerp(
            lrx,
            lry,
            lrz,
            lrw,
            rrx,
            rry,
            rrz,
            rrw,
          );
          cachedSlerp[from] = slerpEntry;
        }
        return {
          position,
          rotation: evaluateCachedSlerp(slerpEntry, share),
        };
      },
      {
        forProjection(
          nextProjection: IAutoMovieFilmView.IProjection,
        ): IPlacementReader | null {
          if (nextProjection === activeProjection) return reader;
          if (!hasGateStation) return bindTrack(nextProjection, initialReadAt);
          const ownCache: (IRead | null | undefined)[] = new Array<
            IRead | null | undefined
          >(keys.length);
          const fallbackCache: (IRead | null | undefined)[] = new Array<
            IRead | null | undefined
          >(keys.length);

          function getOwn(i: number): IRead | null {
            const cached: IRead | null | undefined = ownCache[i];
            if (cached !== undefined) return cached;
            if (!needed[i]) {
              ownCache[i] = null;
              return null;
            }
            const goal: IStation = keys[i]!.goal;
            if (goal.type === "single" || goal.type === "pair") {
              if (!regionValid[i]) {
                ownCache[i] = null;
                return null;
              }
              const fit: IComposition | null = compositionForGate(
                goal,
                nextProjection,
              );
              const resolved: IRead | null = fit
                ? makeCompositionRead(fit)
                : null;
              ownCache[i] = resolved;
              return resolved;
            }
            const resolved: IRead = nonGateReads[i]!;
            ownCache[i] = resolved;
            return resolved;
          }

          function nextReadAt(i: number): IRead | null {
            const cached: IRead | null | undefined = fallbackCache[i];
            if (cached !== undefined) return cached;
            if (!needed[i]) {
              fallbackCache[i] = null;
              return null;
            }
            const entry: IRead | null = getOwn(i);
            if (entry !== null) {
              fallbackCache[i] = entry;
              return entry;
            }
            for (let j: number = i - 1; j >= 0; --j) {
              const prev: IRead | null = getOwn(j);
              if (prev !== null) {
                fallbackCache[i] = prev;
                return prev;
              }
            }
            for (let j: number = i + 1; j < keys.length; ++j) {
              const next: IRead | null = getOwn(j);
              if (next !== null) {
                fallbackCache[i] = next;
                return next;
              }
            }
            fallbackCache[i] = null;
            return null;
          }

          // When no non-gate key guarantees a valid fallback, verify at least one
          // needed gate key succeeds (stopping at the first valid key in O(1)).
          if (!hasNonGateStation) {
            let anyValid: boolean = false;
            for (let i: number = 0; i < keys.length; ++i) {
              if (!needed[i] || !regionValid[i]) continue;
              if (getOwn(i) !== null) {
                anyValid = true;
                break;
              }
            }
            if (!anyValid) return null;
          }
          return bindTrack(nextProjection, nextReadAt);
        },
      },
    );
    return reader;
  }

  // Non-looping segment timing; world poses are evaluated at one instant and blended as rigid poses.
  return conclude<IPlacementReader | null>(
    bindTrack(projection, initialReadAt),
    found,
  );
}

/**
 * Dimensionless shortest-arc dot-product threshold (`cos(1.81 deg) = 0.9995`,
 * full rotation <= 3.62 deg) above which {@link slerpQuaternion} switches from
 * spherical linear interpolation to normalized linear interpolation (nlerp) to
 * avoid dividing by a near-zero `sin(theta)` across all unit quaternions.
 *
 * @reference [Shoemake, "Animating Rotation with Quaternion Curves"](https://doi.org/10.1145/325334.325242):
 *   shortest-arc spherical linear interpolation of unit quaternions with small-angle linear fallback
 */
const QUATERNION_NLERP_DOT_THRESHOLD: number = 0.9995;

/** Precompute shortest-arc slerp parameters (`theta`, `sin(theta)`) once per endpoint rotation pair. */
function prepareCachedSlerp(
  lrx: number,
  lry: number,
  lrz: number,
  lrw: number,
  rrx: number,
  rry: number,
  rrz: number,
  rrw: number,
): ICachedSlerp {
  const cosine: number = lrx * rrx + lry * rry + lrz * rrz + lrw * rrw;
  const sign: number = cosine < 0 ? -1 : 1;
  const x: number = rrx * sign;
  const y: number = rry * sign;
  const z: number = rrz * sign;
  const w: number = rrw * sign;
  const shortestCosine: number = cosine * sign;
  if (shortestCosine > QUATERNION_NLERP_DOT_THRESHOLD) {
    return {
      lrx,
      lry,
      lrz,
      lrw,
      rrx,
      rry,
      rrz,
      rrw,
      x,
      y,
      z,
      w,
      nlerp: true,
      theta: 0,
      sine: 1,
    };
  }
  const theta: number = AutoMovieGeometryMath.acos(shortestCosine);
  const sine: number = AutoMovieGeometryMath.sin(theta);
  return {
    lrx,
    lry,
    lrz,
    lrw,
    rrx,
    rry,
    rrz,
    rrw,
    x,
    y,
    z,
    w,
    nlerp: false,
    theta,
    sine,
  };
}

/** Evaluate a prepared shortest-arc slerp at `ratio` without repeating `acos` or `sin(theta)`. */
function evaluateCachedSlerp(
  entry: ICachedSlerp,
  ratio: number,
): IAutoMovieQuaternion {
  if (entry.nlerp) {
    return AutoMovieGeometryQuaternion.normalize({
      x: entry.lrx + (entry.x - entry.lrx) * ratio,
      y: entry.lry + (entry.y - entry.lry) * ratio,
      z: entry.lrz + (entry.z - entry.lrz) * ratio,
      w: entry.lrw + (entry.w - entry.lrw) * ratio,
    });
  }
  const wa: number = AutoMovieGeometryMath.sin((1 - ratio) * entry.theta) / entry.sine;
  const wb: number = AutoMovieGeometryMath.sin(ratio * entry.theta) / entry.sine;
  return AutoMovieGeometryQuaternion.normalize({
    x: entry.lrx * wa + entry.x * wb,
    y: entry.lry * wa + entry.y * wb,
    z: entry.lrz * wa + entry.z * wb,
    w: entry.lrw * wa + entry.w * wb,
  });
}

interface ICachedSlerp {
  readonly lrx: number;
  readonly lry: number;
  readonly lrz: number;
  readonly lrw: number;
  readonly rrx: number;
  readonly rry: number;
  readonly rrz: number;
  readonly rrw: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
  readonly nlerp: boolean;
  readonly theta: number;
  readonly sine: number;
}

interface ICachedAround {
  readonly lpx: number;
  readonly lpy: number;
  readonly lpz: number;
  readonly lrx: number;
  readonly lry: number;
  readonly lrz: number;
  readonly lrw: number;
  readonly rpx: number;
  readonly rpy: number;
  readonly rpz: number;
  readonly rrx: number;
  readonly rry: number;
  readonly rrz: number;
  readonly rrw: number;
  readonly cx: number;
  readonly cy: number;
  readonly cz: number;
  readonly blend: ((share: number) => IAutoMovieResolvedCamera | null) | null;
}

interface IPlacementReader {
  (
    sample: ICameraSample,
    parents: ReadonlyMap<object, IAutoMovieRigidTransform>,
    place: typeof placeCamera,
  ): IAutoMovieResolvedCamera | null;
  readonly forProjection: (
    gate: IAutoMovieFilmView.IProjection,
  ) => IPlacementReader | null;
}
