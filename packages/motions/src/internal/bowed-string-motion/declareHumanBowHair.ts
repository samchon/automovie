import type {
  IAutoMovieMotionHumanInstrumentStroke,
  IAutoMovieMotionHumanPartDrawAcross,
} from "@automovie/interface";

import type { HumanBowPhase } from "./HumanBowPhase";

/**
 * Draw the right hand's bow hair across one sounding point of a string.
 *
 * @see https://doi.org/10.3813/AAA.918314
 */
export function declareHumanBowHair(
  props: IAutoMovieMotionHumanInstrumentStroke.IBowHair,
): IAutoMovieMotionHumanPartDrawAcross<HumanBowPhase | "end"> {
  return {
    type: "drawAcross",
    props: {
      side: "right",
      edge: { prop: props.bow, from: "hairFrog", to: "hairTip" },
      bar: props.string,
      at: props.sounding,
      tilt: props.tilt,
      travel: props.travel,
      clearance: props.clearance,
      elbow: { type: "forearmLevel" },
      ready: "ready",
      start: "contact",
      end: "lift",
      lifted: "end",
    },
  };
}
