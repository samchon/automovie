import type {
  IAutoMovieConstraintError,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { STEREO_STAGE } from "../spatial-sound/STEREO_STAGE";
import { soundLayoutFault } from "../spatial-sound/soundLayoutFault";
import { productionSoundFinding } from "./productionSoundFinding";

/**
 * Leave out of a plan what no mix can follow, so that the rest of it is heard: a layout
 * that is none, a number of channels beside that of the loudspeakers, and a ducking of the
 * music outside its range.
 *
 * @param errors Takes a finding for each value that was left out.
 * @returns The plan as it is mixed, with the channels of its loudspeakers.
 */
export function settleSoundPlan(
  plan: IAutoMovieProductionSoundPlan,
  errors: IAutoMovieConstraintError[],
): IAutoMovieProductionSoundPlan {
  const { layout, scoreDucking, ...rest }: IAutoMovieProductionSoundPlan = plan;
  const fault: string | null = layout ? soundLayoutFault(layout) : null;
  if (fault)
    errors.push(productionSoundFinding(
      "range", "$input.plan.layout.speakers", layout!.speakers.map((
        { label },
      ): string => label),
      "Loudspeakers with a label each, of which one or more take the whole range of frequencies",
      `${fault} The layout is left out, and the film is mixed for a stereo pair.`,
      "Correct the layout, or leave it out for stereo.",
    ));
  const channels: number = layout && !fault
    ? layout.speakers.length
    : STEREO_STAGE.channels;
  if (plan.channels !== channels && !fault)
    errors.push(productionSoundFinding(
      "range", "$input.plan.channels", plan.channels, `${channels}, one for each loudspeaker`,
      `A mix for ${channels} loudspeakers cannot have ${plan.channels} channels, so it has ${channels}.`,
      "State the number of loudspeakers, or a layout with as many as there are channels.",
    ));
  const ducks: boolean = !!scoreDucking && scoreDucking.gain >= 0 && scoreDucking.gain <= 1 &&
    scoreDucking.attackFrames >= 0 && scoreDucking.releaseFrames >= 0;
  if (scoreDucking && !ducks)
    errors.push(productionSoundFinding(
      "range", "$input.plan.scoreDucking", scoreDucking,
      "A gain from 0 to 1 and nonnegative whole frames of attack and release",
      "The ducking of the music lies outside its range, so the music keeps its level under speech.",
      "Correct the value, or leave the ducking out.",
    ));
  return {
    ...rest,
    channels,
    ...(layout && !fault ? { layout } : {}),
    ...(ducks ? { scoreDucking } : {}),
  };
}
