import type { IAutoMovieMotionHumanAquaticCrew } from "@automovie/interface";
import { AutoMovieMotionHumanAquaticCrew } from "../../authoring/AutoMovieMotionHumanAquaticCrew";
import { AutoMovieMotionHumanCue } from "../../perform/index";

import type { AutoMovieMotionHumanAquatic } from "../../sport/AutoMovieMotionHumanAquatic";

/**
 * Stage the contact timing for two rowers on one placed hull stroke.
 */
export function aquaticDoubleScull<Link extends string>(
  props: IAutoMovieMotionHumanAquaticCrew.IProps<Link>,
): AutoMovieMotionHumanAquatic.IDoubleScull {
  const stroke: IAutoMovieMotionHumanAquaticCrew.IPrepared =
    AutoMovieMotionHumanAquaticCrew.prepareScull(props);
  return {
    stroke,
    cues: AutoMovieMotionHumanCue.instants({
      instants: [
        { label: "catch", time: stroke.catch },
        { label: "extraction", time: stroke.extraction },
        { label: "nextCatch", time: stroke.nextCatch },
      ],
    }),
  };
}
