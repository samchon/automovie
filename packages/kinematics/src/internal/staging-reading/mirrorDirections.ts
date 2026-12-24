import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirection,
  IAutoMovieDirections,
} from "@automovie/interface";

import { DIRECTION_NAMES } from "./DIRECTION_NAMES";
import type { IMirror } from "./IMirror";
import { scaleScalar } from "./scaleScalar";

/** What holds between two frames, in the axes of a mirrored one. */
export function mirrorDirections(
  { signs, hand }: IMirror,
  hold: AutoMovieResolvedNumbers<IAutoMovieDirections>,
): AutoMovieResolvedNumbers<IAutoMovieDirections> {
  const sides: readonly number[] = [
    signs.x,
    signs.y,
    signs.z,
    hand * signs.x,
    hand * signs.y,
    hand * signs.z,
  ];
  return Object.fromEntries(
    DIRECTION_NAMES.flatMap((name, index: number) => {
      const direction = hold[name];
      return direction === undefined
        ? []
        : [[name, mirror(direction, sides[index]!)]];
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
