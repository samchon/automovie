import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanSkinDatum } from "../../../generation/body/surface/AutoMovieHumanSkinDatum";

/**
 * A skin datum on a scaled wall: its in-plane offset from the path point at its own station scaled by the ratio there. A ratio of
 * exactly one returns the point itself.
 */
export function humanSkinDatumSkin(
  point: AutoMovieVector3Tuple,
  wall: AutoMovieHumanSkinDatum.IWall,
): AutoMovieVector3Tuple {
  const station: number = wall.station(point);
  const [a, b]: readonly [number, number] = wall.ratio(station);
  if (a <= 0 || b <= 0) throw new Error("skin datum ratios must be positive");
  if (a === 1 && b === 1) return point;
  const frame: AutoMovieHumanSkinDatum.IFrame = wall.at(station);
  const q: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(point, [
    frame.origin[0]!,
    frame.origin[1]!,
    frame.origin[2]!,
  ]);
  const u: AutoMovieVector3Tuple = [frame.u[0]!, frame.u[1]!, frame.u[2]!];
  const v: AutoMovieVector3Tuple = [frame.v[0]!, frame.v[1]!, frame.v[2]!];
  return AutoMovieGeometrySolidVector.add(
    point,
    AutoMovieGeometrySolidVector.add(
      AutoMovieGeometrySolidVector.scale(
        u,
        (a - 1) * AutoMovieGeometrySolidVector.dot(q, u),
      ),
      AutoMovieGeometrySolidVector.scale(
        v,
        (b - 1) * AutoMovieGeometrySolidVector.dot(q, v),
      ),
    ),
  );
}
