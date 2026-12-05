import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { preparePhysicalHullLoop } from "./preparePhysicalHullLoop";
import { summarizePhysicalHullFaces } from "./summarizePhysicalHullFaces";

/**
 * The hull of reflected points from the hull of their source: face order and
 * tolerance stay the source's, each normal is reflected with the points, and
 * each loop is ordered again on the reflected coordinates.
 *
 * @param points The source's points reflected by `mirrorX`.
 * @param source The hull of the source points.
 * @returns The hull of `points`.
 */
export function mirrorPhysicalHullFaces(
  points: readonly IAutoMovieVector3[],
  source: IAutoMoviePhysicalHullFaces.IHull,
): IAutoMoviePhysicalHullFaces.IHull {
  /**
   * Use actual reflected coordinates in the same face membership, loop and
   * summary owners.
   */
  const used: boolean[] = points.map((): boolean => false);
  const readLoop: ReturnType<typeof preparePhysicalHullLoop> =
    preparePhysicalHullLoop(points);
  const faces: IAutoMoviePhysicalHullFaces.IFace[] = source.faces.map(
    (
      face: IAutoMoviePhysicalHullFaces.IFace,
    ): IAutoMoviePhysicalHullFaces.IFace => {
      const normal: IAutoMovieVector3 = {
        x: -face.normal.x,
        y: face.normal.y,
        z: face.normal.z,
      };
      const member: boolean[] = points.map(
        (point: IAutoMovieVector3): boolean =>
          AutoMovieEngineVector3.dot(normal, point) - face.offset >=
          -source.tolerance,
      );
      const loop: number[] = readLoop(member, normal);
      for (const index of loop) used[index] = true;
      return {
        normal,
        offset: face.offset,
        loop: loop.map((index: number): IAutoMovieVector3 => points[index]!),
      };
    },
  );
  return summarizePhysicalHullFaces(points, faces, used, source.tolerance);
}
