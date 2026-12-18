import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanFitGoals,
} from "@automovie/interface";

import type { ISupportKeyPosture } from "../motion-compiler/support/ISupportKeyPosture";

/** A stated key on the action's clock, its posture read on the performer. */
export interface IPrepareHumanKeyedSupportPreferred extends Pick<
  IAutoMovieMotionHumanBase.ISupportKey,
  "angles" | "stop"
> {
  /** The key's place among the authored ones. */
  index: number;

  /** The instant's name. */
  name: string;

  /** The action second. */
  time: number;

  /** The posture the fit stays nearest; keys that repeat one share it. */
  posture: ISupportKeyPosture;

  /** Where the centre of mass lies. */
  centre?: IAutoMovieMotionHumanFitGoals.ICentre;
}
