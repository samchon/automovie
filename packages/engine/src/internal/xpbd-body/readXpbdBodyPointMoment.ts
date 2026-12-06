import type { IAutoMovieVector3 } from "@automovie/interface";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";


/** Compute a world force or impulse moment about the body's centre of mass. */
export function readXpbdBodyPointMoment(
  point: IAutoMovieVector3,
  center: IAutoMovieVector3,
  vector: IAutoMovieVector3,
): IAutoMovieVector3 {
  return crossVector3(
    subtractVector3(point, center),
    vector,
  );
}
