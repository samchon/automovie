import type { IAutoMovieVector3 } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { add } from "../vectors/vector3/add";
import { addScaled } from "../vectors/vector3/addScaled";
import { cross } from "../vectors/vector3/cross";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import type { ISeparationCore } from "./ISeparationCore";
import { SEPARATION_SIDES } from "./SEPARATION_SIDES";
import { prepareSeparationHull } from "./prepareSeparationHull";

/** Cosine and sine toward each corner of the polygon. They depend on no request. */
const CORNERS: readonly (readonly [number, number])[] = Array.from(
  { length: SEPARATION_SIDES },
  (_, side) => {
    const angle: number = (2 * Math.PI * side) / SEPARATION_SIDES;
    return [cosBinary64(angle), sinBinary64(angle)];
  },
);

/**
 * Prepare a hull with a flat disc around each of its points, such as a cylinder, a
 * wheel or a coin.
 *
 * @param points One point at least, metres.
 * @param axis Unit axis square to the disc.
 * @param disc Its radius, metres, above 0.
 * @param radius Metres by which the whole is grown after that.
 * @param position Translation applied after preparing the axis and the rim.
 */
export function prepareSeparationRound(
  points: readonly IAutoMovieVector3[], axis: IAutoMovieVector3, disc: number, radius: number,
  position?: IAutoMovieVector3,
): ISeparationCore {
  const transform = position && { position, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  // Of the three axes the one that leans most from the disc's own gives the clearest direction across.
  const [x, y, z]: readonly [number, number, number] = [
    Math.abs(axis.x),
    Math.abs(axis.y),
    Math.abs(axis.z),
  ];
  const one: IAutoMovieVector3 = normalize(
    cross(
      axis,
      x <= y && x <= z
        ? { x: 1, y: 0, z: 0 }
        : y <= z
          ? { x: 0, y: 1, z: 0 }
          : { x: 0, y: 0, z: 1 },
    ),
  );
  const two: IAutoMovieVector3 = cross(axis, one);
  const reach: number = disc / cosBinary64(Math.PI / SEPARATION_SIDES);
  const rim: readonly IAutoMovieVector3[] = CORNERS.map(
    ([cosine, sine]) => addScaled(scale(one, reach * cosine), two, reach * sine),
  );
  return prepareSeparationHull(points, radius, {
    axis: Float64Array.of(axis.x, axis.y, axis.z),
    radius: disc,
    margin: reach - disc,
    outer: prepareSeparationHull(
      points.flatMap((point) => rim.map((corner) => add(point, corner))),
      radius, null, transform,
    ),
  }, transform);
}
