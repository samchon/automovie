import type { IAutoMovieMotionHumanDrinkingArm } from "@automovie/interface";

import { humanDrinkingArmDrinks } from "./AutoMovieMotionHumanDrinkingArm";
import type { IHumanDrinkingLeanMisses } from "./IHumanDrinkingLeanMisses";

/*
 * A reader of the arms one lean's attempt tried.
 * Returns: The reader, holding nothing yet.
 */
export function humanDrinkingLeanMisses(): IHumanDrinkingLeanMisses {
  let miss: number | undefined;
  return {
    begin: (): void => {
      miss = undefined;
    },
    see: (arm: IAutoMovieMotionHumanDrinkingArm.IArm): void => {
      if (
        humanDrinkingArmDrinks(arm) &&
        (miss === undefined || arm.tilt < miss)
      )
        miss = arm.tilt;
    },
    least: (): number | undefined => miss,
  };
}
