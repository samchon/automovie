import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { mid } from "./mid";
import { sub } from "./sub";
import { cross } from "./cross";
import { unit } from "./unit";
import { perpendicular } from "./perpendicular";

export function humerus(
  gh: AutoMovieVector3Tuple,
  el: AutoMovieVector3Tuple,
  em: AutoMovieVector3Tuple,
): IAutoMovieHumanSegmentFrame {
  const Y: AutoMovieVector3Tuple = unit(sub(gh, mid(el, em)));
  const X: AutoMovieVector3Tuple = perpendicular(
    cross(sub(el, gh), sub(em, gh)),
    Y,
  );
  return { origin: gh, axes: [X, Y, cross(X, Y)] };
}
