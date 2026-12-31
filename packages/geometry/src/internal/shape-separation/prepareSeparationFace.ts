import type { IAutoMoviePhysicalShape, IAutoMovieVector3 } from "@automovie/interface";

import { preparePhysicalHullLoop } from "../convex-hull/physical-hull/preparePhysicalHullLoop";
import { identity } from "../rigid-transforms/transform/identity";
import { scale } from "../vectors/vector3/scale";
import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationDisc } from "./ISeparationDisc";
import { assembleSeparationCore } from "./assembleSeparationCore";

/**
 * Prepare a flat convex face without thickness, or the point or line that its
 * corners shrink to.
 *
 * @param points Corners on one plane, in any order.
 * @param normal The plane's unit normal, to either side.
 * @param radius Metres by which the face is grown.
 * @param disc The disc that grows it before the radius.
 */
export function prepareSeparationFace(
  points: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
  radius: number,
  disc: ISeparationDisc | null = null,
  transform?: IAutoMoviePhysicalShape["transform"],
): ISeparationCore {
  const { translation: position, rotation } = identity();
  const loop: readonly number[] = points.length < 3
    ? points.map((_, i) => i)
    : preparePhysicalHullLoop(points)(
        [],
        normal,
        points.map((_, i) => i),
      );
  const corners: readonly IAutoMovieVector3[] = loop.map((i) => points[i]!);
  const round: readonly number[] = corners.map((_, i) => i);
  // The two sides of the face, each counter-clockwise seen from its own side.
  return corners.length < 3
    ? assembleSeparationCore(
        transform ?? { position, rotation },
        corners,
        [],
        [],
        radius,
        disc,
      )
    : assembleSeparationCore(
        transform ?? { position, rotation },
        corners,
        [round, [...round].reverse()],
        [normal, scale(normal, -1)],
        radius,
        disc,
      );
}
