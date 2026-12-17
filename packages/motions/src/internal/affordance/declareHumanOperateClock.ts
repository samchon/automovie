import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesTravel,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { HUMAN_OPERATE_DWELL } from "./HUMAN_OPERATE_DWELL";
import type { OperatePhase } from "./OperatePhase";

/**
 * Time a hand's work on a part: an aimed reach to its width, a brief dwell, the
 * work, a second dwell and a return as long as the reach.
 */
export function declareHumanOperateClock(props: {
  /** The distance to the part. */
  reach: IAutoMovieMotionHumanPhasesTravel;

  /** The part's width, metres. */
  width: number;

  /** How long the work takes. */
  stroke: IAutoMovieMotionHumanPhases.Length;

  /** The performer's manner. */
  manner: IAutoMovieMotionManner | undefined;
}): IAutoMovieMotionHumanPhases.ISequence<OperatePhase, "stroke"> {
  return {
    phases: [
      {
        name: "reach",
        length: { type: "aimed", reach: props.reach, target: props.width },
        event: false,
      },
      {
        name: "ready",
        length: { type: "range", range: HUMAN_OPERATE_DWELL },
        still: true,
      },
      { name: "strokeStart", length: props.stroke },
      {
        name: "strokeEnd",
        length: { type: "range", range: HUMAN_OPERATE_DWELL, repeat: 1 },
        still: true,
      },
      {
        name: "relax",
        length: { type: "aimed", reach: props.reach, target: props.width },
      },
    ],
    names: { strokeEnd: "stroke" },
    ...(props.manner === undefined ? {} : { manner: props.manner }),
  };
}
