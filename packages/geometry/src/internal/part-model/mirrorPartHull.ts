import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePhysicalHullLoop } from "../convex-hull/physical-hull/preparePhysicalHullLoop";
import { summarizePhysicalHullFaces } from "../convex-hull/physical-hull/summarizePhysicalHullFaces";
import { dot } from "../vectors/vector3/dot";
import { certifyPrismIncidence } from "./certifyPrismIncidence";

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

  const prism = certifyPrismIncidence(points, source);
  const used: boolean[] = reflectedPoints.map((): boolean => false);
  const readLoop: ReturnType<typeof preparePhysicalHullLoop> =
    preparePhysicalHullLoop(reflectedPoints);
  const faces: IAutoMoviePhysicalHullFaces.IFace[] = source.faces.map(
    (
      face: IAutoMoviePhysicalHullFaces.IFace,
      ordinal: number,
    ): IAutoMoviePhysicalHullFaces.IFace => {
      const normal: IAutoMovieVector3 = flip(face.normal);
      let loop: number[];
      if (prism) {
        const n = points.length / 2;
        if (ordinal < 2) {
          // For a cap the projected axes are (0, nz, 0) and (-1, 0, 0).
          const base = ordinal * n;
          let first = 0;
          for (let i = 1; i < n; ++i) {
            const a = reflectedPoints[base + i]!;
            const b = reflectedPoints[base + first]!;
            if (normal.z * a.y < normal.z * b.y || (a.y === b.y && a.x > b.x))
              first = i;
          }
          const step = ordinal === 0 ? 1 : -1;
          loop = Array.from({ length: n }, (_, i) => base + (first + step * i + n) % n);
        } else {
          const i = ordinal - 2;
          const j = (i + 1) % n;
          loop = readLoop([], normal, [i, j, n + i, n + j]);
        }
      } else {
        const member: boolean[] = reflectedPoints.map(
          (point: IAutoMovieVector3): boolean =>
            dot(normal, point) - face.offset >= -source.tolerance,
        );
        loop = readLoop(member, normal);
      }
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
