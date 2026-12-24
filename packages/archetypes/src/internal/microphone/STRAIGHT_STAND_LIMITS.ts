import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { BOOM_STAND_LIMITS } from "./BOOM_STAND_LIMITS";

/** Limits of the straight stand's sizes that its maker does not publish. */
export const STRAIGHT_STAND_LIMITS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeMicrophone.Dimension,
      IAutoMovieModelLimit<AutoMovieArchetypeMicrophone.Dimension>
    >
  >
> = {
  lower: BOOM_STAND_LIMITS.lower,
  upper: BOOM_STAND_LIMITS.upper,
  overlap: BOOM_STAND_LIMITS.overlap,
  clip: BOOM_STAND_LIMITS.clip,
  clipWidth: BOOM_STAND_LIMITS.clipWidth,
  baseHeight: authoredLimit("m", "Height of the round base."),
};
