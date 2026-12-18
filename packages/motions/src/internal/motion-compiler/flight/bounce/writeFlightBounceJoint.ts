import type { IAutoMovieVector3 } from "@automovie/interface";

/** Append one cubic span of a vertical displacement from `origin`, level axes held. */
export function writeFlightBounceJoint(
  coefficients: number[],
  origin: IAutoMovieVector3,
  value: number = 0,
  rate: number = 0,
  quadratic: number = 0,
  cubic: number = 0,
): void {
  coefficients.push(
    origin.x,
    0,
    0,
    0,
    origin.y + value,
    rate,
    quadratic,
    cubic,
    origin.z,
    0,
    0,
    0,
  );
}
