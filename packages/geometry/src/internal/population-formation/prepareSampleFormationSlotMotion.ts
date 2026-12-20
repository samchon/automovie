import type {
  IAutoMovieFormationSlotMotion,
  IAutoMovieFormationSlotState,
} from "@automovie/interface";

import { IAutoMovieGeometryIdentityFormationSlotState } from "../../constants/IAutoMovieGeometryIdentityFormationSlotState";
import { compareFormationSlotCues } from "./compareFormationSlotCues";
import { prepareFormationSlotSegment } from "./prepareFormationSlotSegment";
import { prepareHeldFormationSegments } from "./prepareHeldFormationSegments";

export function prepareSampleFormationSlotMotion(
  motions: readonly IAutoMovieFormationSlotMotion[],
  formation: string,
  slot: number,
): (t: number) => IAutoMovieFormationSlotState {
  const cues = motions
    .filter((cue): boolean => cue.formation === formation && cue.slots.includes(slot))
    .sort(compareFormationSlotCues);
  return prepareHeldFormationSegments(
    cues.map(prepareFormationSlotSegment),
    IAutoMovieGeometryIdentityFormationSlotState,
  );
}
