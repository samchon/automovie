import type { IAutoMovieStagingOpponent } from "@automovie/interface";

import type { IPlaceShape } from "./IPlaceShape";
import type { IPlanePoint } from "./IPlanePoint";

/**
 * The lines that keep all corners of an end inside a convex part of a surface.
 *
 * Each line is moved inward by the farthest corner of the end along its normal, which is
 * exact for a convex outline. A point and an edge are closed by lines on both sides, so only an
 * end without a width lies on them.
 *
 * @param corners Corners of the end from its own origin, in the axes of the outline.
 */
export function borderShapes(
  outline: readonly IPlanePoint[], corners: readonly IPlanePoint[], by: IAutoMovieStagingOpponent,
): readonly IPlaceShape[] {
  const edge = (from: IPlanePoint, x: number, z: number): IPlaceShape => {
    const inward: number = corners.reduce(
      (most, corner) => Math.max(most, x * corner.x + z * corner.z),
      Number.NEGATIVE_INFINITY,
    );
    return { type: "edge", x, z, size: x * from.x + z * from.z - inward, by };
  };
  const sides: readonly (readonly [from: IPlanePoint, x: number, z: number])[] = outline.flatMap(
    (from, index) => {
      const to: IPlanePoint = outline[(index + 1) % outline.length]!;
      const [x, z] = [to.x - from.x, to.z - from.z];
      const length: number = Math.sqrt(x * x + z * z);
      return length > 0 ? [[from, x / length, z / length] as const] : [];
    },
  );
  if (sides.length === 0)
    return [[1, 0], [-1, 0], [0, 1], [0, -1]].map((
    [x, z],
  ) => edge(outline[0]!, x!, z!));
  // Along an edge its two sides lead there and back, and each of them ends at the other's begin.
  if (outline.length === 2)
    return sides.flatMap(([from, along, across]) => [edge(from, across, -along), edge(from, -along, -across)]);
  const area: number = outline.reduce((sum, { x, z }, index) => {
    const next: IPlanePoint = outline[(index + 1) % outline.length]!;
    return sum + (x * next.z - next.x * z);
  }, 0);
  const sign: number = area > 0 ? 1 : -1;
  return sides.map(([from, along, across]) =>
    edge(from, sign * across, -sign * along),
  );
}
