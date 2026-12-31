import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirection,
  IAutoMovieDirections,
} from "@automovie/interface";

import type { IMirror } from "./IMirror";
import { directionSigns } from "./directionSigns";
import { scaleScalar } from "./scaleScalar";

/** What holds between two frames, in the axes of a mirrored one. */
export function mirrorDirections(
  mirrored: IMirror,
  hold: AutoMovieResolvedNumbers<IAutoMovieDirections>,
): AutoMovieResolvedNumbers<IAutoMovieDirections> {
  const sides: ReturnType<typeof directionSigns> = directionSigns(mirrored);
  return Object.fromEntries(
    AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.flatMap((name) => {
      const direction = hold[name];
      return direction === undefined
        ? []
        : [[name, mirror(direction, sides[name])]];
    }),
  );

  function mirror(
    direction: AutoMovieResolvedNumbers<IAutoMovieDirection>,
    side: number,
  ): AutoMovieResolvedNumbers<IAutoMovieDirection> {
    if (side > 0) return direction;
    if (direction.type === "held")
      return { type: "held", value: scaleScalar(direction.value, -1, 0) };
    if (direction.type !== "bounded") return direction;
    const { least, most } = direction;
    return {
      type: "bounded",
      ...(most === undefined ? {} : { least: scaleScalar(most, -1, 0) }),
      ...(least === undefined ? {} : { most: scaleScalar(least, -1, 0) }),
    };
  }
}
