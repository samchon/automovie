import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { mid } from "./mid";
import { sub } from "./sub";
import { cross } from "./cross";
import { unit } from "./unit";
import { perpendicular } from "./perpendicular";

export function forearm(
  elbow: AutoMovieVector3Tuple,
  us: AutoMovieVector3Tuple,
  rs: AutoMovieVector3Tuple,
  el: AutoMovieVector3Tuple,
  em: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const e: AutoMovieVector3Tuple = mid(el, em);
  const Y: AutoMovieVector3Tuple = unit(sub(e, us));
  const X: AutoMovieVector3Tuple = perpendicular(
    cross(sub(e, us), sub(rs, us)),
    Y,
  );
  return { origin: elbow, axes: [X, Y, cross(X, Y)] };
}
