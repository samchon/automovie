import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
  IAutoMovieRigSolidGround,
  IAutoMovieStagedBody,
  IAutoMovieStagedBound,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { ISolidSize } from "../staged-motion/ISolidSize";
import { boundMotion } from "../staged-motion/boundMotion";
import { boxGap } from "../staged-motion/boxGap";
import { createTerrainLookup } from "../staged-motion/createTerrainLookup";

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
 *
 * @param work Charged the links of the asked bodies before their ways are bounded, and those of one body again
 *   before its root-local bound is made.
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
  work?: IAutoMovieWorkObserver,
): (a: number, linkA: number, b: number, linkB: number) => number {
  const isMap: boolean = !Array.isArray(bodies);
  const askedMap: ReadonlyMap<number, ReadonlySet<number>> | undefined = isMap
    ? (bodies as ReadonlyMap<number, ReadonlySet<number>>)
    : undefined;
  const bodyIds: Int32Array = isMap
    ? Int32Array.from(askedMap!.keys())
    : Int32Array.from(bodies as readonly number[]);
  work?.debit("operations", bodyIds.reduce((sum, body) => sum + (motion.bodies[body]?.rig.links.length ?? 0), 0));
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
    work?.debit("operations", staged.rig.links.length);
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

  // Measuring a link already collected its terrain. Only whole bodies
  // and links without a measured entry need the separate lookup.
  let terrain: ReturnType<typeof createTerrainLookup> | undefined;
  const hasTerrainLink = (body: number, link: number): boolean => {
    const staged = motion.bodies[body];
    if (staged && link >= 0) {
      const measured = measuredCache?.get(staged.rig)?.get(link);
      if (measured !== undefined) return measured.grounds.length > 0;
    }
    return (terrain ??= createTerrainLookup(motion.bodies))(body, link);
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
