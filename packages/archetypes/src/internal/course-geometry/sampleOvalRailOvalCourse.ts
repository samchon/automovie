import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeOval } from "../../core/AutoMovieArchetypeOval";
import { measureOvalCourse } from "./measureOvalCourse";
import { placeOnOvalCourse } from "./placeOnOvalCourse";

/** Sample one lap of the rail in metres and leave the closure to the caller. */
export function sampleOvalRailOvalCourse(
  oval: AutoMovieArchetypeOval.IOval,
  spacing: number,
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (let s: number = 0; s < measureOvalCourse(oval) - 1e-9; s += spacing)
    points.push(placeOnOvalCourse(oval, s, 0));
  return points;
}
