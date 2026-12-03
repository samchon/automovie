import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEntryState,
} from "@automovie/interface";

import type { IWalkStepFootAirborne } from "./IWalkStepFootAirborne";
import { walkStrideAirborne } from "./walkStrideAirborne";
import { walkStrideToesOf as toesOf } from "./walkStrideToesOf";

/*
 * The foot in the air as it entered, for its first swing.
 * Parameter entry: The entry state.
 * Parameter doubleFlight: Whether both feet entered in the air.
 * Returns: A foot's placement, toes and velocity, or undefined for a standing
 * foot.
 */
export function prepareWalkStrideFlying(
  entry: IAutoMovieMotionHumanEntryState,
  doubleFlight: boolean,
): (side: AutoMovieHumanSide) => IWalkStepFootAirborne | undefined {
  const airborne: AutoMovieHumanSide | undefined = walkStrideAirborne(entry);
  return (side: AutoMovieHumanSide): IWalkStepFootAirborne | undefined => {
    if (!doubleFlight && side !== airborne) return undefined;
    const { ankle, rotation, velocity }: IAutoMovieMotionHumanEntryState.IFoot =
      entry.feet[side];
    return {
      foot: {
        placement: { ankle: { ...ankle }, rotation: { ...rotation } },
        toes: toesOf(entry.posture, side),
      },
      velocity: { ...velocity },
    };
  };
}
