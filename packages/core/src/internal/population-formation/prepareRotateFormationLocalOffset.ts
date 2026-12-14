import type {
  IAutoMovieVector3,
} from "@automovie/interface";

export function prepareRotateFormationLocalOffset(
  headingDeg: number,
): (offset: IAutoMovieVector3) => IAutoMovieVector3 {
  const radians: number = (headingDeg * Math.PI) / 180;
  const cosine: number = Math.cos(radians);
  const sine: number = Math.sin(radians);
  return (offset: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: offset.x * cosine + offset.z * sine,
    y: offset.y,
    z: -offset.x * sine + offset.z * cosine,
  });
}
