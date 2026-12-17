import type {
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateInsert,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { strikeTarget } from "../striking-actions/strikeTarget";
import { declareHumanOperatingPace } from "./declareHumanOperatingPace";

/**
 * State what a hand does to a mechanism, how wide the part it aims at is and how
 * fast it works the part. The widths and paces are provisional.
 */
export function declareHumanMechanism(
  kind: Exclude<
    IAutoMovieMotionHumanOperate.IMechanism,
    IAutoMovieMotionHumanOperateInsert.IMechanism
  >,
): IHumanMechanism {
  switch (kind.kind) {
    case "button":
      return {
        surface: "indexTip",
        mechanism: { type: "press", travel: kind.travel ?? 0.005 },
        width: 0.02,
        length: declareHumanOperatingPace(0.25, "s"),
      };
    case "knob":
      // A turn clockwise to the hand is left-handed about the normal it faces.
      return {
        surface: "grip",
        mechanism: { type: "turn", angle: -kind.turn },
        width: 0.05,
        speed: declareHumanOperatingPace(180, "degrees/s"),
      };
    case "slider":
      return {
        surface: "grip",
        mechanism: { type: "slide", travel: kind.travel, along: "normal" },
        width: 0.03,
        speed: declareHumanOperatingPace(0.4, "m/s"),
      };
    case "hinge":
      return {
        surface: "grip",
        mechanism: {
          type: "swing",
          angle: kind.swing,
          ...(kind.hinge === undefined
            ? {}
            : {
                toward: "normal",
                hinge: {
                  type: "proportional",
                  of: strikeTarget(kind.hinge),
                  axes: "world",
                },
              }),
          ...(kind.load === undefined ? {} : { load: kind.load }),
        },
        width: 0.03,
        speed: declareHumanOperatingPace(0.6, "m/s"),
      };
  }
}

/** The part a hand works and the way it moves. */
export interface IHumanMechanism {
  /** The hand surface on the part. */
  surface: "indexTip" | "grip";

  /** How the part moves. */
  mechanism: IAutoMovieMotionHumanGrip.IMechanism;

  /** The part's width across the hand's aim, metres. */
  width: number;

  /** The mean speed of the work; none for a part worked in a set time. */
  speed?: IAutoMovieMotionHumanGrip.IDrive["speed"];

  /** The time the work takes; as long as its speed needs when absent. */
  length?: IAutoMovieMotionHumanPhases.Length;
}
