import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelEquation,
  IAutoMovieTransform,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { axis } from "../rigid-transforms/transform/axis";
import { cross, dot, length, subtract } from "../vectors/vector3";

/** What an equation between two places misses, in metres, or in radians between two directions. */
export function equationRows(
  equation: IAutoMovieModelEquation,
  place: (at: IAutoMovieModelAnchor) => IAutoMovieTransform,
): readonly number[] {
  const of: IAutoMovieTransform = place(equation.of);
  switch (equation.type) {
    case "meet": {
      const { x, y, z } = subtract(
        of.translation,
        place(equation.with).translation,
      );
      return [x, y, z];
    }
    case "distance":
      if (equation.distance <= 0)
        throw new RangeError("Places at no distance take meet");
      return [
        length(subtract(of.translation, place(equation.from).translation)) - equation.distance,
      ];
    case "on": {
      const plane: IAutoMovieTransform = place(equation.plane);
      return [
        dot(axis(plane, "y"), subtract(of.translation, plane.translation)) - (equation.height ?? 0),
      ];
    }
    case "angle": {
      if (equation.angle <= 0 || equation.angle >= 180)
        throw new RangeError("Directions along one line take parallel");
      const a = axis(of, "y");
      const b = axis(place(equation.to), "y");
      return [
        atan2Binary64(length(cross(a, b)), dot(a, b)) - equation.angle * (Math.PI / 180),
      ];
    }
    case "parallel": {
      const { x, y, z } = cross(axis(of, "y"), axis(place(equation.to), "y"));
      return [x, y, z];
    }
  }
}
