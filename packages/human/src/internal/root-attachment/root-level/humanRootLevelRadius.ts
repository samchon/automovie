import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import type { IHumanRootLevelField } from "./IHumanRootLevelField";

/**
 * Normalize two independently supplied bare calipers in their actual fixed
 * source frame.
 */
export function humanRootLevelRadius(
  frame: IAutoMovieLoftSectionFrame,
  depth: number,
  breadth: number,
): IHumanRootLevelField {
  if (
    ![depth, breadth].every((value: number): boolean => value > 0)
  )
    throw new Error("elliptic root level needs positive calipers");
  const a: number = depth / 2;
  const b: number = breadth / 2;
  if (a <= 0 || b <= 0) throw new Error("root level caliper half underflow");
  return {
    value: (point: AutoMovieVector3Tuple): number => {
      const q: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        point,
        frame.origin,
      );
      const u: number = AutoMovieGeometrySolidVector.dot(q, frame.u) / a;
      const v: number = AutoMovieGeometrySolidVector.dot(q, frame.v) / b;
      return u * u + v * v;
    },
    gradient: (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const q: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
        point,
        frame.origin,
      );
      return AutoMovieGeometrySolidVector.add(
        AutoMovieGeometrySolidVector.scale(
          frame.u,
          (2 * (AutoMovieGeometrySolidVector.dot(q, frame.u) / a)) / a,
        ),
        AutoMovieGeometrySolidVector.scale(
          frame.v,
          (2 * (AutoMovieGeometrySolidVector.dot(q, frame.v) / b)) / b,
        ),
      );
    },
  };
}
