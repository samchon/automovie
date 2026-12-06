import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { prepareSweepAndPrune } from "../spatial-search/prepareSweepAndPrune";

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
 * Each collider's bounds are read once and swept by the engine's one
 * sort-and-sweep (`prepareSweepAndPrune`), which reports every two whose
 * boxes overlap on all three axes, boundaries included. A pair responds
 * unless both colliders belong to one body or neither body is dynamic: Box2D
 * drops a candidate whose shapes share a body (`b2FlushCandidatePairs`,
 * `src/broad_phase.c:193-197`) and crosses its static tree only with the
 * dynamic one, never with itself (`b2CrossPairsTask`, `src/broad_phase.c:492-517`,
 * box2d 4f5245d, MIT). Without a dynamic collider nothing is swept.
 *
 * Per call: n bounds reads, one sweep and one sort of the found pairs.
 */
export function readXpbdContactCandidates(
  colliders: readonly IXpbdContactCandidate[],
): number[] {
  const n: number = colliders.length;
  if (!colliders.some(({ body }: IXpbdContactCandidate): boolean => body.dynamic))
    return [];
  const bounds: Float64Array = new Float64Array(n * 6);
  for (const [index, collider] of colliders.entries()) {
    const { min, max }: IAutoMoviePhysicalShapeBounds.IResult = collider.bounds();
    const at: number = index * 6;
    bounds[at] = min.x;
    bounds[at + 1] = min.y;
    bounds[at + 2] = min.z;
    bounds[at + 3] = max.x;
    bounds[at + 4] = max.y;
    bounds[at + 5] = max.z;
  }
  const pairs: number[] = [];
  prepareSweepAndPrune(n)(bounds, (i: number, j: number): void => {
    const a: IXpbdCandidateBody = colliders[i]!.body;
    const b: IXpbdCandidateBody = colliders[j]!.body;
    if (a !== b && (a.dynamic || b.dynamic)) pairs.push(i * n + j);
  });
  return pairs.sort((p: number, q: number): number => p - q);
}
