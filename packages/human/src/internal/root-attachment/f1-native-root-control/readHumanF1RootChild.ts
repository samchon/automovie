import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

/**
 * Same local source-native prior at the original material station, in
 * mm/radians.
 */
export function readHumanF1RootChild(
  axis: IAutoMovieViewAxis.IAxis,
  point: AutoMovieVector3Tuple,
  station: number,
): [number, number] {
  const frame: IAutoMovieLoftSectionFrame = axis.at(station);
  const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet?.(station) ?? null;
  if (jet === null)
    throw new Error("child coordinate prior requires its actual path2");
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(
    frame.v,
    frame.u,
  );
  const speed: number = AutoMovieGeometrySolidVector.dot(normal, jet.first.origin);
  if (Math.abs(speed) === Infinity || speed <= 0)
    throw new Error("child path coordinate has no positive speed");
  const q: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    point,
    frame.origin,
  );
  const u: number = AutoMovieGeometrySolidVector.dot(q, frame.u);
  const v: number = AutoMovieGeometrySolidVector.dot(q, frame.v);
  if (u * u + v * v <= 0)
    throw new Error("child polar coordinate is singular on the path");
  return [
    station + AutoMovieGeometrySolidVector.dot(q, normal) / speed,
    Math.atan2(v, u),
  ];
}
