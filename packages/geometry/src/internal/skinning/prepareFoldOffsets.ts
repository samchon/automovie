import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IPreparedFoldOffsets } from "./IPreparedFoldOffsets";
import type { ISkinFoldTopology } from "./ISkinFoldTopology";
import type { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareSkinFolds } from "./prepareSkinFolds";
import { resolveFoldGroups } from "./resolveFoldGroups";

/**
 * Prepare what a pose adds to the rest vertices of a skin with folds: their
 * fairing.
 *
 * @param mesh A mesh whose skin has correctives.
 * @param rest The links at rest, where every displacement is zero.
 * @param topology Optional precomputed immutable rest seam groups and directed
 *   neighbors for `mesh`, reusable across ordinary and wider fold setups.
 * @returns The groups and evaluator. Its buffer is zero away from the folds and valid
 *   until the next pose.
 */
export function prepareFoldOffsets(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  topology?: ISkinFoldTopology,
): IFoldReader {
  const source = topology?.source;
  if (source && source.indices !== mesh.indices) topology = undefined;
  const groups = topology && source && source.positions === mesh.positions &&
    source.physicalVertices === mesh.physicalVertices
    ? topology.groupOf
    : resolveFoldGroups(mesh);
  const correctives = mesh.skin!.correctives!;
  const fair: ReturnType<typeof prepareSkinFolds> =
    prepareSkinFolds(mesh, correctives, rest, groups, topology);
  const offsets: Float64Array = new Float64Array(mesh.positions.length);
  const written: number[] = [];
  let short: number = 0;
  // A caller can edit the returned grouping before any fold has worked.
  // Keep the graph's rest groups private until it has been built.
  let exposed: Int32Array | undefined;
  return {
    get groups(): Int32Array {
      exposed ??= groups.slice();
      return exposed;
    },
    offsets: (posed) => evaluate(posed),
    evaluate,
    written,
    get short(): number {
      return short;
    },
  };

  function evaluate(
    posed: readonly IAutoMovieResolvedBone[],
    transforms?: ReturnType<typeof prepareJointTransforms>,
    requested?: ArrayLike<number>,
  ): Float64Array {
    for (const v of written) {
      const o: number = 3 * v;
      offsets[o] = 0;
      offsets[o + 1] = 0;
      offsets[o + 2] = 0;
    }
    written.length = 0;
    short = fair(posed, offsets, written, transforms, requested);
    return offsets;
  }
}

/** The graph can reuse the enclosing read's pose and list exactly the rows it wrote. */
interface IFoldReader extends IPreparedFoldOffsets {
  /** With `requested` vertices, only their displacements are worked out. */
  readonly evaluate: (
    posed: readonly IAutoMovieResolvedBone[],
    transforms?: ReturnType<typeof prepareJointTransforms>,
    requested?: ArrayLike<number>,
  ) => Float64Array;
  readonly written: readonly number[];
}
