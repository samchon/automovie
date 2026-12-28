import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalHullLoop } from "../convex-hull/physical-hull/preparePhysicalHullLoop";
import { summarizePhysicalHullFaces } from "../convex-hull/physical-hull/summarizePhysicalHullFaces";
import { dot } from "../vectors/vector3/dot";

/**
 * Reflect convex hull points and face descriptors across the coordinate plane normal to
 * `across` (`x = 0`, `y = 0`, or `z = 0`), preserving face order and tolerance while
 * re-ordering every face loop for outward winding.
 */
export function mirrorPartHull(
  points: readonly IAutoMovieVector3[],
  source: IAutoMoviePhysicalHullFaces.IHull | undefined,
  across: "x" | "y" | "z",
): {
  readonly points: IAutoMovieVector3[];
  readonly hull?: IAutoMoviePhysicalHullFaces.IHull;
} {
  const flip = (v: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: across === "x" ? -v.x : v.x,
    y: across === "y" ? -v.y : v.y,
    z: across === "z" ? -v.z : v.z,
  });
  const reflectedPoints: IAutoMovieVector3[] = points.map(flip);
  if (!source) return { points: reflectedPoints };

  const used: boolean[] = reflectedPoints.map((): boolean => false);
  const readLoop: ReturnType<typeof preparePhysicalHullLoop> =
    preparePhysicalHullLoop(reflectedPoints);
  const faces: IAutoMoviePhysicalHullFaces.IFace[] = source.faces.map(
    (
      face: IAutoMoviePhysicalHullFaces.IFace,
    ): IAutoMoviePhysicalHullFaces.IFace => {
      const normal: IAutoMovieVector3 = flip(face.normal);
      const member: boolean[] = reflectedPoints.map(
        (point: IAutoMovieVector3): boolean =>
          dot(normal, point) - face.offset >= -source.tolerance,
      );
      const loop: number[] = readLoop(member, normal);
      for (const index of loop) used[index] = true;
      return {
        normal,
        offset: face.offset,
        loop: loop.map(
          (index: number): IAutoMovieVector3 => reflectedPoints[index]!,
        ),
      };
    },
  );
  return {
    points: reflectedPoints,
    hull: summarizePhysicalHullFaces(
      reflectedPoints,
      faces,
      used,
      source.tolerance,
    ),
  };
}
