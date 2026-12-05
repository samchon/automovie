import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanStandSettle } from "./IHumanStandSettle";

/**
 * Refuse a stance whose feet the entry left unplanted too high above the floor:
 * a quintic settle peaks at 10 / sqrt(3) times its drop over the squared settle
 * time, so a drop it would pull down faster than gravity invents a floor the
 * body is not standing on.
 */
export function prepareRequireStandFloor(
  context: IAutoMovieMotionHumanActionContext,
  stand: IHumanStandSettle,
): (duration: number) => void {
  const drop: number = stand.from.y - stand.middle.y;
  const airborne: boolean =
    !context.entry.feet.left.planted && !context.entry.feet.right.planted;
  return (duration: number): void => {
    if (
      airborne &&
      ((10 / Math.sqrt(3)) * drop) / (duration * duration) >
        AutoMovieEngineGravity.STANDARD
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "base",
        value: drop,
        reason: `the entry is ${drop.toFixed(2)} m above the floor with no foot planted, so a stand has nothing to land on`,
        fix: "end the preceding action on the floor, for example a wireFlight to standing height or a wireArrest",
      });
  };
}
