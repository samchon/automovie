import {
  AutoMovieEngineCurve,
  AutoMovieEngineMeshPath,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanContourSleeveMesh } from "./IHumanContourSleeveMesh";
import type { IHumanContourSleeveParams } from "./IHumanContourSleeveParams";
import type { IHumanContourSleeveRing } from "./IHumanContourSleeveRing";

/**
 * Tessellate a closed limb sleeve mesh between a proximal boundary ring,
 * intermediate contour rings, and a distal boundary ring using Newell polygon
 * orientation and exact contour-strip triangulation.
 *
 * Mathematical basis (`Derived` topology & orientation):
 * - Computes each ring's Newell area normal (`AutoMovieEngineMeshPath.newell`)
 *   and aligns every contour walk consistently against the distal ring's
 *   measured outward/distal normal.
 * - Triangulates adjacent contour walks in the injected physical chart
 *   (`params.unitScale`, `params.zSign`) via
 *   `AutoMovieEngineCurve.tessellateContourStrip64`, preserving exact input
 *   vertex coordinates in the returned buffer and ensuring consistent outward
 *   triangle winding along the distal ring.
 */
export function buildHumanContourSleeve(
  proximal: IHumanContourSleeveRing,
  rows: readonly IHumanContourSleeveRing[],
  distal: IHumanContourSleeveRing,
  params: IHumanContourSleeveParams,
): IHumanContourSleeveMesh {
  if (params.unitScale <= 0)
    throw new Error("contour sleeve requires a strictly positive unitScale");
  if (proximal.points.length < 3 || distal.points.length < 3)
    throw new Error(
      "contour sleeve requires at least 3 vertices on proximal and distal rings",
    );

  const positions: number[] = [];
  const indices: number[] = [];
  const identity: Map<AutoMovieVector3Tuple, number> = new Map();

  function orientation(ring: IHumanContourSleeveRing): number {
    return Math.sign(
      AutoMovieEngineSolidVector.dot(
        AutoMovieEngineMeshPath.newell(ring.points),
        ring.normal,
      ),
    );
  }

  const sign: number = -orientation(distal);
  if (sign === 0)
    throw new Error(
      "contour sleeve distal ring has no physical Newell orientation",
    );

  const scale: number = params.unitScale;
  const zSign: 1 | -1 = params.zSign;
  const walks: AutoMovieVector3Tuple[][] = [proximal, ...rows, distal].map(
    (ring: IHumanContourSleeveRing): AutoMovieVector3Tuple[] => {
      const points: AutoMovieVector3Tuple[] = ring.points.map(
        ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
          const point: AutoMovieVector3Tuple = [
            x * scale,
            y * scale,
            zSign * z * scale,
          ];
          identity.set(point, positions.push(x, y, z) / 3 - 1);
          return point;
        },
      );
      return orientation(ring) === sign ? points : points.reverse();
    },
  );

  for (let i: number = 1; i < walks.length; ++i) {
    AutoMovieEngineCurve.tessellateContourStrip64(
      walks[i - 1]!,
      walks[i]!,
      (
        a: AutoMovieVector3Tuple,
        b: AutoMovieVector3Tuple,
        c: AutoMovieVector3Tuple,
      ): void => {
        indices.push(identity.get(a)!, identity.get(b)!, identity.get(c)!);
      },
      (point: AutoMovieVector3Tuple): string => String(identity.get(point)),
      ({
        qualified,
        diagnostics,
      }: Parameters<
        NonNullable<
          Parameters<typeof AutoMovieEngineCurve.tessellateContourStrip64>[4]
        >
      >[0]): void => {
        if (!qualified)
          throw new Error(
            `contour sleeve strip ${i} refused: ${diagnostics.join("; ")}`,
          );
      },
    );
  }

  const last: number = positions.length / 3 - distal.points.length;
  const direction: number = indices.findIndex(
    (a: number, i: number): boolean =>
      a === last && indices[i - (i % 3) + ((i + 1) % 3)] === last + 1,
  );
  if (direction < 0) {
    for (let i: number = 0; i < indices.length; i += 3) {
      [indices[i + 1], indices[i + 2]] = [indices[i + 2]!, indices[i + 1]!];
    }
  }
  return { positions, indices };
}
