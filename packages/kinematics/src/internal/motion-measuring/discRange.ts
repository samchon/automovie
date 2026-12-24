import type { IEnclosed } from "./IEnclosed";
import type { ISurfacePoints } from "./ISurfacePoints";
import type { ITrackSpan } from "./ITrackSpan";
import { heightRange } from "./heightRange";

/**
 * Enclose how far the rim of a disc of the second frame goes below its middle, toward the XZ
 * plane of the first one.
 *
 * It is the radius times the sine of the angle between the axis of the disc and the normal of
 * the plane. The cosine is the upward part of the axis, which is a point of the second frame
 * without its place.
 */
export function discRange(
  span: ITrackSpan,
  disc: ISurfacePoints.IDisc | null,
): IEnclosed {
  if (disc === null) return { least: 0, most: 0, first: 0, last: 0 };
  const placed: ITrackSpan = {
    ...span,
    place: span.place.map((axis) => axis.map(() => 0)),
    placeErrors: [0, 0, 0],
    speed: 0,
  };
  const { least, most, first, last }: IEnclosed = heightRange(
    placed,
    disc.axis,
  );
  const below = (cosine: number): number => disc.radius *
    Math.sqrt(Math.max(0, 1 - cosine * cosine));
  const [near, far]: readonly [number, number] = [
    least > 0 ? least : most < 0 ? -most : 0,
    Math.max(Math.abs(least), Math.abs(most)),
  ];
  return {
    least: below(far),
    most: below(near),
    first: below(first),
    last: below(last),
  };
}
