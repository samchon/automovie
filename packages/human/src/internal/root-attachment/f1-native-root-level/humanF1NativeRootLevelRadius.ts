import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import type { IHumanF1NativeRootLevelField } from "./IHumanF1NativeRootLevelField";

/**
 * Normalize two independently supplied bare calipers in their actual fixed
 * source frame.
 */
export function humanF1NativeRootLevelRadius(
  frame: IAutoMovieLoftSectionFrame,
  depth: number,
  breadth: number,
): IHumanF1NativeRootLevelField {
  if (
    ![depth, breadth].every((value: number): boolean => value > 0)
  )
    throw new Error("elliptic root level needs positive calipers");
  const a: number = depth / 2;
  const b: number = breadth / 2;
  if (a <= 0 || b <= 0) throw new Error("root level caliper half underflow");
  return {
    value: (point: AutoMovieVector3Tuple): number => {
      const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(point, frame.origin);
      const u: number = AutoMovieEngineSolidVector.dot(q, frame.u) / a;
      const v: number = AutoMovieEngineSolidVector.dot(q, frame.v) / b;
      const result: number = u * u + v * v;
      if (Math.abs(result) === Infinity)
        throw new Error("root radius level overflowed");
      return result;
    },
    gradient: (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(point, frame.origin);
      return AutoMovieEngineSolidVector.add(
        AutoMovieEngineSolidVector.scale(frame.u, (2 * (AutoMovieEngineSolidVector.dot(q, frame.u) / a)) / a),
        AutoMovieEngineSolidVector.scale(frame.v, (2 * (AutoMovieEngineSolidVector.dot(q, frame.v) / b)) / b),
      );
    },
  };
}
