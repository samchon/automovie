import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieRigSolidGround,
  IAutoMovieStagedBody,
  IAutoMovieStagedBound,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { ISolidSize } from "../staged-motion/ISolidSize";
import { boundMotion } from "../staged-motion/boundMotion";

/**
 * Bound the least distance between two links over an interval using box-only motion bounds
 * (skipping unconsumed velocity, turn, acceleration, spin, and leap outputs while keeping
 * identical `least`/`most` boxes).
 *
 * When `bodies` is a map of body -> queried link indices, only those links and their
 * ancestor/carrier dependency closure are measured, swept, and enclosed.
 *
 * For same-body link pairs whose world boxes overlap solely due to common root/carrier
 * rigid travel, cancels the shared rigid root transform in a lazy root-local bound and
 * returns the tighter valid lower bound `max(worldGap, localGap)` (skipping any link
 * detached via `parted`).
 */
export function boundApartLinks(
  motion: IAutoMovieStagedMotion,
  bodies: readonly number[] | ReadonlyMap<number, ReadonlySet<number>>,
  interval: IAutoMovieMotionInterval,
  measuredCache?: Map<
    IAutoMovieResolvedRig,
    Map<
      number,
      {
        readonly sizes: readonly ISolidSize[];
        readonly grounds: readonly IAutoMovieRigSolidGround[];
      }
    >
  >,
): (a: number, linkA: number, b: number, linkB: number) => number {
  const isMap: boolean = !Array.isArray(bodies);
  const askedMap: ReadonlyMap<number, ReadonlySet<number>> | undefined = isMap
    ? (bodies as ReadonlyMap<number, ReadonlySet<number>>)
    : undefined;
  const bodyIds: Int32Array = isMap
    ? Int32Array.from(askedMap!.keys())
    : Int32Array.from(bodies as readonly number[]);
  const bounds = boundMotion(
    {
      motion,
      interval,
      bodies: bodyIds,
      links: true,
    },
    true,
    askedMap,
    measuredCache,
  );
  const boxes: Map<number, Map<number, IAutoMovieStagedBound>> = new Map();
  for (let i: number = 0; i < bounds.value.length; ++i) {
    const bound: IAutoMovieStagedBound = bounds.value[i]!;
    let byLink = boxes.get(bound.body);
    if (byLink === undefined) {
      byLink = new Map();
      boxes.set(bound.body, byLink);
    }
    byLink.set(bound.link, bound);
  }

  let localCache: Map<number, Map<number, IAutoMovieStagedBound> | null> | undefined;
  let partedAncestorsCache: Map<number, ReadonlySet<number>> | undefined;

  const isPartedLink = (body: number, link: number): boolean => {
    const staged: IAutoMovieStagedBody | undefined = motion.bodies[body];
    if (!staged?.parted?.length) return false;
    partedAncestorsCache ??= new Map();
    let partedLinks = partedAncestorsCache.get(body);
    if (partedLinks === undefined) {
      const set = new Set<number>();
      for (const one of staged.parted) {
        if (one.interval.start <= interval.end && interval.start <= one.interval.end)
          set.add(one.link);
      }
      partedLinks = set;
      partedAncestorsCache.set(body, partedLinks);
    }
    if (partedLinks.size === 0) return false;
    const { links } = staged.rig;
    for (let at: number = link; at >= 0; at = links[at]!.parent) {
      if (partedLinks.has(at)) return true;
    }
    return false;
  };

  const localBoxesOf = (body: number): Map<number, IAutoMovieStagedBound> | null => {
    localCache ??= new Map();
    if (localCache.has(body)) return localCache.get(body)!;
    const staged: IAutoMovieStagedBody | undefined = motion.bodies[body];
    if (!staged) {
      localCache.set(body, null);
      return null;
    }
    const queryLinks: ReadonlySet<number> | undefined = askedMap?.get(body);
    const t0: number = Math.min(interval.start, motion.interval.start);
    const t1: number = Math.max(interval.end, motion.interval.end, t0 + 1);
    const zeroPos: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(t0, t1),
      coefficients: new Float64Array(12),
    };
    const identityRot: IAutoMovieStagedCurve = {
      kind: "attitude",
      width: 4,
      times: Float64Array.of(t0, t1),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
    };
    const posIndex: number = motion.curves.length;
    const rotIndex: number = posIndex + 1;
    const curves: readonly IAutoMovieStagedCurve[] = [
      ...motion.curves,
      zeroPos,
      identityRot,
    ];
    const fixedBody: IAutoMovieStagedBody = {
      ...staged,
      placements: staged.placements.map((placement) => ({
        type: "free" as const,
        interval: placement.interval,
        place: posIndex,
        attitude: rotIndex,
      })),
    };
    const localBodies: IAutoMovieStagedBody[] = motion.bodies.slice();
    localBodies[body] = fixedBody;
    const localMotion: IAutoMovieStagedMotion = {
      ...motion,
      curves,
      bodies: localBodies,
    };
    const localResult = boundMotion(
      {
        motion: localMotion,
        interval,
        bodies: Int32Array.of(body),
        links: true,
      },
      true,
      queryLinks === undefined ? undefined : new Map([[body, queryLinks]]),
      measuredCache,
    );
    if (!localResult.success || localResult.value.length === 0) {
      localCache.set(body, null);
      return null;
    }
    const byLink: Map<number, IAutoMovieStagedBound> = new Map();
    for (let i: number = 0; i < localResult.value.length; ++i) {
      const bound = localResult.value[i]!;
      byLink.set(bound.link, bound);
    }
    localCache.set(body, byLink);
    return byLink;
  };

  const directedGap = (aboveLeast: number, belowMost: number): number => {
    if (!Number.isFinite(aboveLeast) || !Number.isFinite(belowMost)) return 0;
    const raw: number = aboveLeast - belowMost;
    if (!(raw > 0)) return 0;
    if (!Number.isFinite(raw)) return Math.max(aboveLeast, -belowMost);
    const lo: number = AutoMovieGeometryMath.adjacentFloat64(raw, false);
    return lo > 0 ? lo : 0;
  };
  const axisGap = (
    aLeast: number,
    aMost: number,
    bLeast: number,
    bMost: number,
  ): number =>
    aLeast > bMost
      ? directedGap(aLeast, bMost)
      : bLeast > aMost
        ? directedGap(bLeast, aMost)
        : 0;
  const lowerProduct = (a: number, b: number): number => {
    const p: number = a * b;
    if (!(p > 0)) return 0;
    const lo: number = AutoMovieGeometryMath.adjacentFloat64(p, false);
    return lo > 0 ? lo : 0;
  };
  const lowerSum = (a: number, b: number): number => {
    const s: number = a + b;
    if (!(s > 0)) return 0;
    const lo: number = AutoMovieGeometryMath.adjacentFloat64(s, false);
    return lo > 0 ? lo : 0;
  };
  const boxGap = (
    one: IAutoMovieStagedBound | undefined,
    other: IAutoMovieStagedBound | undefined,
    oneHasTerrain: boolean,
    otherHasTerrain: boolean,
  ): number => {
    if (one === undefined || other === undefined) return 0;
    const gx: number = axisGap(one.least.x, one.most.x, other.least.x, other.most.x);
    // Terrain extends infinitely downward in world Y: a link below terrain's face
    // (`other.most.y < terrain.least.y`) penetrates the ground rather than clearing it.
    // Suppress the downward directed Y gap whenever the upper side carries terrain,
    // while retaining XZ gaps and certified separation above terrain.
    const gyOneAbove: number = oneHasTerrain
      ? 0
      : directedGap(one.least.y, other.most.y);
    const gyOtherAbove: number = otherHasTerrain
      ? 0
      : directedGap(other.least.y, one.most.y);
    const gy: number = gyOneAbove > gyOtherAbove ? gyOneAbove : gyOtherAbove;
    const gz: number = axisGap(one.least.z, one.most.z, other.least.z, other.most.z);
    // Max-component lower bound first; only compute scaled downward Euclidean norm
    // when multiple axes separate the boxes, so overflow never certifies arbitrary separation.
    const m: number = Math.max(gx, gy, gz);
    if (!(m > 0)) return 0;
    const separatedAxes: number = (gx > 0 ? 1 : 0) + (gy > 0 ? 1 : 0) + (gz > 0 ? 1 : 0);
    if (separatedAxes <= 1) return m;
    const scale = (g: number): number => {
      if (g === 0) return 0;
      if (g === m) return 1;
      const q: number = g / m;
      const lo: number = AutoMovieGeometryMath.adjacentFloat64(q, false);
      return lo > 0 ? lo : 0;
    };
    const rx: number = scale(gx);
    const ry: number = scale(gy);
    const rz: number = scale(gz);
    const sumSq: number = lowerSum(
      lowerSum(lowerProduct(rx, rx), lowerProduct(ry, ry)),
      lowerProduct(rz, rz),
    );
    const root: number = Math.max(
      1,
      AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(sumSq), false),
    );
    const prod: number = m * root;
    if (!Number.isFinite(prod)) return m;
    const gap: number = AutoMovieGeometryMath.adjacentFloat64(prod, false);
    return gap > m ? gap : m;
  };

  // Cache per-link terrain flags once per body so cross-body and same-body checks stay O(1).
  const terrainByBody: Map<number, Uint8Array> = new Map();
  const hasTerrainLink = (body: number, link: number): boolean => {
    let flags: Uint8Array | undefined = terrainByBody.get(body);
    if (flags === undefined) {
      const staged: IAutoMovieStagedBody | undefined = motion.bodies[body];
      if (!staged) return false;
      flags = new Uint8Array(staged.rig.links.length);
      const rawById: Map<string, boolean> = new Map();
      for (const rawLink of staged.rig.rig.links) {
        if (rawLink.solids.some(({ kind }) => kind === "terrain"))
          rawById.set(rawLink.id, true);
      }
      if (rawById.size > 0) {
        for (let i: number = 0; i < staged.rig.links.length; ++i) {
          if (rawById.get(staged.rig.links[i]!.id)) flags[i] = 1;
        }
      }
      terrainByBody.set(body, flags);
    }
    return flags[link] === 1;
  };

  return (a: number, linkA: number, b: number, linkB: number): number => {
    const terrainA: boolean = hasTerrainLink(a, linkA);
    const terrainB: boolean = hasTerrainLink(b, linkB);
    const worldGap: number = boxGap(
      boxes.get(a)?.get(linkA),
      boxes.get(b)?.get(linkB),
      terrainA,
      terrainB,
    );
    if (
      a !== b ||
      linkA === linkB ||
      isPartedLink(a, linkA) ||
      isPartedLink(a, linkB) ||
      terrainA ||
      terrainB
    )
      return worldGap;
    // Same-body links share T_root(t) (a rigid isometry). Canceling T_root(t) gives a
    // tighter valid lower bound whenever root/carrier translation inflated world AABBs.
    const local = localBoxesOf(a);
    if (local === null) return worldGap;
    const localGap: number = boxGap(local.get(linkA), local.get(linkB), false, false);
    return localGap > worldGap ? localGap : worldGap;
  };
}
