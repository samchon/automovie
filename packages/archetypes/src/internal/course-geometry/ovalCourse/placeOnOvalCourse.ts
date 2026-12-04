import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeOval } from "../../../core/AutoMovieArchetypeOval";

import { measureOvalCourse } from "./measureOvalCourse";

/**
 * Wrap signed rail distance, apply the lateral lane offset and place the resulting point at the course's heading.
 */
export function placeOnOvalCourse(
  oval: AutoMovieArchetypeOval.IOval,
  distance: number,
  offset: number,
): IAutoMovieVector3 {
  const total: number = measureOvalCourse(oval);
  const s: number = ((distance % total) + total) % total;
  const half: number = oval.straight / 2;
  const out: number = oval.radius + offset;
  const turn: number = Math.PI * oval.radius;

  // In the oval's frame: `a` ahead along the home straight, `b` to the runner's left, toward the infield.
  let a: number;
  let b: number;
  if (s < oval.straight) {
    a = -half + s;
    b = -out;
  } else if (s < oval.straight + turn) {
    const angle: number = (s - oval.straight) / oval.radius;
    a = half + out * Math.sin(angle);
    b = -out * Math.cos(angle);
  } else if (s < 2 * oval.straight + turn) {
    a = half - (s - oval.straight - turn);
    b = out;
  } else {
    const angle: number = (s - 2 * oval.straight - turn) / oval.radius;
    a = -half - out * Math.sin(angle);
    b = out * Math.cos(angle);
  }
  const h: number = oval.heading * AutoMovieArchetypeUnits.DEGREE;
  const left: number = h + Math.PI / 2;
  return {
    x: oval.centre.x + a * Math.sin(h) + b * Math.sin(left),
    y: oval.centre.y,
    z: oval.centre.z + a * Math.cos(h) + b * Math.cos(left),
  };
}
