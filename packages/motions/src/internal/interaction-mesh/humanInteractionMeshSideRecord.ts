import { AutoMovieCoreMath, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieTetrahedralizedMesh,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanInteractionMeshSideSide } from "./IHumanInteractionMeshSideSide";

/**
 * The sides of a mesh over its reference points.
 *
 *   A side is every tetrahedron whose reference volume exceeds what the
 *   joggle alone could give it.
 *
 * @param mesh The mesh.
 * @param reference The key pose's points, world metres.
 * @param extent The points' extent, metres.
 * @param accuracy The adaptation's geometric accuracy, metres.
 * @returns The sides.
 */
export function humanInteractionMeshSideRecord(
  mesh: IAutoMovieTetrahedralizedMesh,
  reference: readonly IAutoMovieVector3[],
  extent: number,
  accuracy: number,
): IHumanInteractionMeshSideSide[] {
  const joggle: number =
    AutoMovieCoreMath.DELAUNAY_JOGGLE * Number.EPSILON * extent;
  const flat: number = 3 * (2 * Math.sqrt(3) * joggle) * (2 * extent) ** 2;
  return mesh.tetrahedra
    .filter(
      (t: readonly [number, number, number, number]): boolean =>
        AutoMovieCoreMath.delaunayVolume(reference, t) > flat,
    )
    .map((
      corners: IHumanInteractionMeshSideSide["corners"],
    ): IHumanInteractionMeshSideSide => {
      const [a, b, c, d] = corners;
      const e1: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        reference[b]!,
        reference[a]!,
      );
      const e2: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        reference[c]!,
        reference[a]!,
      );
      const e3: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        reference[d]!,
        reference[a]!,
      );
      const bc: IAutoMovieVector3 = AutoMovieCoreVector3.cross(e1, e2);
      const bd: IAutoMovieVector3 = AutoMovieCoreVector3.cross(e1, e3);
      const cd: IAutoMovieVector3 = AutoMovieCoreVector3.cross(e2, e3);
      const area: number = Math.max(
        AutoMovieCoreVector3.length(bc),
        AutoMovieCoreVector3.length(bd),
        AutoMovieCoreVector3.length(cd),
        AutoMovieCoreVector3.length(AutoMovieCoreVector3.add(AutoMovieCoreVector3.subtract(cd, bd), bc)),
      );
      // The activation distance is physical, even for a very thin
      // reference element. Using the element's thin original altitude as
      // its own distance would leave that element effectively unprotected.
      return { corners, area, activation: accuracy };
    });
}
