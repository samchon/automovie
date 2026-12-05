import type {
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A bounded collider and the identity and response class of its body. */
interface IXpbdContactCandidate {
  readonly body: IXpbdCandidateBody;
  bounds(): IAutoMoviePhysicalShapeBounds.IResult;
}

interface IXpbdCandidateBody {
  readonly dynamic: boolean;
}

/**
 * The collider pairs whose world bounds overlap and that may respond, each
 * coded `i * n + j` with creation indices `i < j` among `n` colliders, in
 * ascending order: the order of the plain double loop over creation order,
 * so the pair indices, the filter's calls and every later pass repeat it
 * bit for bit.
 *
 * Sort and sweep (Baraff 1992, "Dynamic Simulation of Non-Penetrating Rigid
 * Bodies", section 7.4; Ericson 2005, "Real-Time Collision Detection",
 * 7.5.1): sort by the lower endpoint on one axis, breaking ties by creation
 * index. For each interval, a later interval overlaps on that axis exactly
 * when its lower endpoint is at or below the current upper endpoint. Test
 * the other two axes with the same closed-boundary rule.
 *
 * Like Box2D's b2PairQueryCallback, scan only compatible response classes.
 * A dynamic collider scans the whole later suffix. An inactive collider
 * scans the dynamic suffix in the same order. Each eligible pair therefore
 * has exactly one visit if its projections overlap.
 * https://github.com/erincatto/box2d/blob/8c661469c9507d3ad6fbd2fea3f1aa71669c2fe3/src/broad_phase.c#L176-L220
 */
export function readXpbdContactCandidates(
  colliders: readonly IXpbdContactCandidate[],
): number[] {
  const n: number = colliders.length;
  let dynamicCount: number = 0;
  const worldBounds: IAutoMoviePhysicalShapeBounds.IResult[] = colliders.map(
    (
      collider: IXpbdContactCandidate,
    ): IAutoMoviePhysicalShapeBounds.IResult => {
      if (collider.body.dynamic) ++dynamicCount;
      return collider.bounds();
    },
  );
  if (dynamicCount === 0) return [];
  if (dynamicCount === 1) {
    // One moving collider needs only a single closed-box query. Visiting the
    // other colliders in creation order also orders the encoded pairs.
    // Jolt BroadPhaseBruteForce::CollideAABox:
    // https://github.com/jrouwe/JoltPhysics/blob/7f019b736a52c6ab2585583d588308cd50615292/Jolt/Physics/Collision/BroadPhase/BroadPhaseBruteForce.cpp#L121-L144
    const dynamicIndex: number = colliders.findIndex(
      (collider: IXpbdContactCandidate): boolean => collider.body.dynamic,
    );
    const source: IXpbdCandidateBody = colliders[dynamicIndex]!.body;
    const { min, max }: IAutoMoviePhysicalShapeBounds.IResult =
      worldBounds[dynamicIndex]!;
    const pairs: number[] = [];
    for (let j: number = 0; j < n; j++) {
      const other: IAutoMoviePhysicalShapeBounds.IResult = worldBounds[j]!;
      if (
        source === colliders[j]!.body ||
        min.x > other.max.x ||
        other.min.x > max.x ||
        min.y > other.max.y ||
        other.min.y > max.y ||
        min.z > other.max.z ||
        other.min.z > max.z
      )
        continue;
      pairs.push(
        j < dynamicIndex ? j * n + dynamicIndex : dynamicIndex * n + j,
      );
    }
    return pairs;
  }
  const axis: keyof IAutoMovieVector3 = sweepAxis(worldBounds);
  const across: keyof IAutoMovieVector3 = axis === "y" ? "x" : "y";
  const depth: keyof IAutoMovieVector3 = axis === "z" ? "x" : "z";
  // Place the sweep coordinate first so all pairs use the same bound tests.
  const bounds: readonly IAutoMoviePhysicalShapeBounds.IResult[] =
    axis === "x"
      ? worldBounds
      : worldBounds.map(({ min, max }) => ({
          min: { x: min[axis], y: min[across], z: min[depth] },
          max: { x: max[axis], y: max[across], z: max[depth] },
        }));
  const order: number[] = Array.from(
    { length: n },
    (_: unknown, index: number): number => index,
  );
  order.sort(
    (p: number, q: number): number =>
      bounds[p]!.min.x - bounds[q]!.min.x || p - q,
  );
  const dynamicOrder: readonly number[] =
    dynamicCount === n
      ? order
      : order.filter((i: number): boolean => colliders[i]!.body.dynamic);
  const pairs: number[] = [];
  let dynamicBefore: number = 0;
  for (let s: number = 0; s < n; s++) {
    const i: number = order[s]!;
    const bi: IAutoMoviePhysicalShapeBounds.IResult = bounds[i]!;
    const a: IXpbdCandidateBody = colliders[i]!.body;
    const dynamic: boolean = a.dynamic;
    if (dynamic) ++dynamicBefore;
    const later: readonly number[] = dynamic ? order : dynamicOrder;
    const start: number = dynamic ? s + 1 : dynamicBefore;
    const end: number = bi.max.x;
    for (let r: number = start; r < later.length; r++) {
      const j: number = later[r]!;
      const bj: IAutoMoviePhysicalShapeBounds.IResult = bounds[j]!;
      if (bj.min.x > end) break;
      if (
        a === colliders[j]!.body ||
        bi.min.y > bj.max.y ||
        bj.min.y > bi.max.y ||
        bi.min.z > bj.max.z ||
        bj.min.z > bi.max.z
      )
        continue;
      pairs.push(i < j ? i * n + j : j * n + i);
    }
  }
  return pairs.sort((p: number, q: number): number => p - q);
}

/** Estimate which projection has the greatest separation across its span. */
function sweepAxis(
  bounds: readonly IAutoMoviePhysicalShapeBounds.IResult[],
): keyof IAutoMovieVector3 {
  // Small scenes use the original single sweep. Dense projections have a
  // shared coordinate and all score zero, so they keep X on the tie.
  if (bounds.length < 32) return "x";
  // Sample throughout creation order. This only selects the sort key. Every
  // collider still participates in the full sweep on the chosen projection.
  const stride: number = Math.ceil(bounds.length / 16);
  let best: keyof IAutoMovieVector3 = "x";
  let bestScore: number = 0;
  for (const axis of ["x", "y", "z"] as const) {
    let first: number = Infinity;
    let last: number = -Infinity;
    let latestStart: number = -Infinity;
    let earliestEnd: number = Infinity;
    for (let i: number = 0; i < bounds.length; i += stride) {
      const { min, max }: IAutoMoviePhysicalShapeBounds.IResult =
        bounds[i]!;
      first = Math.min(first, min[axis]);
      last = Math.max(last, max[axis]);
      latestStart = Math.max(latestStart, min[axis]);
      earliestEnd = Math.min(earliestEnd, max[axis]);
    }
    const score: number = (latestStart - earliestEnd) / (last - first);
    if (score > bestScore) {
      best = axis;
      bestScore = score;
    }
  }
  return best;
}
