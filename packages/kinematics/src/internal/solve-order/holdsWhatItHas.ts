import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieDirections,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStatement,
  IAutoMovieStaging,
} from "@automovie/interface";

import { directionsBetween } from "../frame-moving/directionsBetween";
import { sameAxes } from "../staging-reading/sameAxes";
import { splitFrame } from "../staging-reading/splitFrame";

/**
 * Whether every pose of one second meets a relation, so that it decides none of them.
 *
 * A direction that is kept from this very second is what the pose makes of it. Any other one asks
 * for a value, and at the moment from which a frame stays, the frame that stays is the moving one
 * itself. When the other side is carried by the same axes, both never move against each other
 * there. The relation then holds what is there already, unless it asks for another place or turn
 * than that, or bounds them away from it.
 *
 * @param values What the relation keeps from other moments.
 */
export function holdsWhatItHas(
  { statement, frames }: IAutoMovieResolvedStatement,
  values: readonly IAutoMovieResolvedReads.IValue[],
  { distance, angle }: IAutoMovieStaging["tolerance"],
  seconds: Float64Array,
  second: number,
): boolean {
  if (statement.type !== "relation" || statement.meet !== "frames")
    return false;
  const isKeptHere = (name: keyof IAutoMovieDirections): boolean => values.some(
    ({ moment, of }): boolean => of.type === "direction" && of.direction === name && seconds[moment] === second,
  );
  const asked = AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.flatMap((name, index: number) => {
    const direction = statement.hold?.[name];
    return direction?.type === "open" || (direction?.type === "kept" && isKeptHere(name))
      ? []
      : [{ direction, index }];
  });
  if (asked.length === 0) return true;

  const [a, b]: readonly splitFrame.ISplit[] = frames.slice(0, 2).map(
    (frame: IAutoMovieResolvedFrame): splitFrame.ISplit =>
      splitAt(frame, seconds, second),
  );
  if (!sameAxes(a!.root, b!.root)) return false;
  const six: Float64Array = directionsBetween(a!.offset, b!.offset);
  return asked.every(({ direction, index }): boolean => {
    const [least, most] = direction === undefined
      ? [0, 0]
      : direction.type === "held"
        ? [direction.value, direction.value]
        : direction.type === "bounded"
          ? [direction.least ?? -Infinity, direction.most ?? Infinity]
          : [null, null];
    if (typeof least !== "number" || typeof most !== "number") return false;
    const tolerance: number = index < 3 ? distance : angle;
    return six[index]! >= least - tolerance && six[index]! <= most + tolerance;
  });
}

/** Read a frame in the axes that carry it at one second, through every frame that stays from then on. */
function splitAt(
  frame: IAutoMovieResolvedFrame,
  seconds: Float64Array,
  second: number,
): splitFrame.ISplit {
  const offsets: splitFrame.ISplit["offset"][] = [];
  let current: IAutoMovieResolvedFrame = frame;
  for (;;) {
    const split: splitFrame.ISplit = splitFrame(current);
    const { root, offset } = split;
    if (
      root.type !== "derived" ||
      root.rule.type !== "held" ||
      seconds[root.moment] !== second
    ) {
      let combined = offset;
      for (let i = offsets.length - 1; i >= 0; --i)
        combined = AutoMovieGeometryRigidTransform.prepareCompose(combined)(offsets[i]!);
      return { root, offset: combined };
    }
    offsets.push(offset);
    current = root.of[0]!;
  }
}
