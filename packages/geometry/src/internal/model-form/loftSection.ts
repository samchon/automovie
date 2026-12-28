import type {
  IAutoMovieModelPoint,
  IAutoMovieModelShapeLoft,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { loftCorners } from "./loftCorners";
import { radialDirections } from "./radialDirections";

/** The corners of a section, as many as the others it goes with take. */
export function loftSection(
  input: IAutoMovieModelShapeLoft.Section,
  others: readonly IAutoMovieModelShapeLoft.Section[],
  sharedCorners?: () => number,
): IAutoMovieVector3[] {
  if (!("radius" in input))
    return input.map((p: IAutoMovieModelPoint): IAutoMovieVector3 => {
      if ("part" in p)
        throw new RangeError("Resolve each section's anchor before construction");
      return p;
    });
  const { radius, arc = { from: 0, to: 360 } } = input;
  // An open arc has one corner more than it has sides.
  const segments: number = input.segments ??
    (sharedCorners ? sharedCorners() : loftCorners(others)) -
      Number(arc.to - arc.from !== 360);
  const directions: IAutoMovieVector2[] = radialDirections(segments, arc);
  return directions.map((
    d: IAutoMovieVector2,
    i: number,
  ): IAutoMovieVector3 => {
    const angle: number = arc.from + (arc.to - arc.from) * i / segments;
    const override: number | undefined = input.at?.find((item) => (item.angle - angle) % 360 === 0)?.radius;
    const x: number = override ?? (typeof radius === "number" ? radius : radius.x);
    const z: number = override ?? (typeof radius === "number" ? radius : radius.z);
    if (x <= 0 || z <= 0)
      throw new RangeError("A regular section requires positive radii");
    return { x: d.x * x, y: input.y, z: d.y * z };
  });
}
