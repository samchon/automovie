import type {
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
} from "@automovie/interface";

import { prepareLerp } from "../keyframes/envelopes/prepareLerp";
import type { IHeldFormationSegment } from "./IHeldFormationSegment";
import { prepareFormationCueRatio } from "./prepareFormationCueRatio";
import { prepareFormationTiltBlend } from "./prepareFormationTiltBlend";
import { prepareFormationVectorBlend } from "./prepareFormationVectorBlend";

export function prepareFormationSlotSegment(
  cue: IAutoMovieFormationSlotMotion,
): IHeldFormationSegment<IAutoMovieFormationSlotState> {
  const ratio = prepareFormationCueRatio(cue);
  const offset = prepareFormationVectorBlend(cue.from.offset, cue.to.offset);
  const facing = prepareLerp(cue.from.facingOffsetDeg, cue.to.facingOffsetDeg);
  const tilt = prepareFormationTiltBlend(cue.from.tilt, cue.to.tilt);
  const { present } = cue.from;
  return {
    start: cue.start,
    end: cue.end,
    retained: cue.to,
    read: (t: number): IAutoMovieFormationSlotState => {
      const progress = ratio(t);
      return {
        present,
        offset: offset(progress),
        facingOffsetDeg: facing(progress),
        ...tilt(progress),
      };
    },
  };
}
