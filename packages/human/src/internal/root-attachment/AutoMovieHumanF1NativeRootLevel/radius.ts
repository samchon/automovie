import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

import type { V } from "./V";
import type { IField } from "./IField";

/*
 * Normalize two independently supplied bare calipers in their actual fixed
 * source frame.
 */
export function radius(
  frame: IAutoMovieLoftSectionFrame,
  depth: number,
  breadth: number,
): IField {
  if (
    ![depth, breadth].every((value: number): boolean => value > 0)
  )
    throw new Error("elliptic root level needs positive calipers");
  const a: number = depth / 2;
  const b: number = breadth / 2;
  if (a <= 0 || b <= 0) throw new Error("root level caliper half underflow");
  return {
    value: (point: V): number => {
      const q: V = AutoMovieEngineSolidVector.sub(point, frame.origin);
      const u: number = AutoMovieEngineSolidVector.dot(q, frame.u) / a;
      const v: number = AutoMovieEngineSolidVector.dot(q, frame.v) / b;
      const result: number = u * u + v * v;
      if (Math.abs(result) === Infinity)
        throw new Error("root radius level overflowed");
      return result;
    },
    gradient: (point: V): V => {
      const q: V = AutoMovieEngineSolidVector.sub(point, frame.origin);
      return AutoMovieEngineSolidVector.add(
        AutoMovieEngineSolidVector.scale(frame.u, (2 * (AutoMovieEngineSolidVector.dot(q, frame.u) / a)) / a),
        AutoMovieEngineSolidVector.scale(frame.v, (2 * (AutoMovieEngineSolidVector.dot(q, frame.v) / b)) / b),
      );
    },
  };
}
