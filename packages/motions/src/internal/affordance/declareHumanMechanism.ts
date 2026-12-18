import type {
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanOperate,
  IAutoMovieMotionHumanOperateInsert,
} from "@automovie/interface";

import { strikeTarget } from "../striking-actions/strikeTarget";

/**
 * State what a hand does to a mechanism.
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
        mechanism: {
          type: "press",
          ...(kind.travel === undefined ? {} : { travel: kind.travel }),
        },
      };
    case "knob":
      // A turn clockwise to the hand is left-handed about the normal it faces.
      return {
        surface: "grip",
        mechanism: { type: "turn", angle: -kind.turn },
      };
    case "slider":
      return {
        surface: "grip",
        mechanism: { type: "slide", travel: kind.travel, along: "normal" },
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
      };
  }
}

/** The part a hand works and the way it moves. */
export interface IHumanMechanism {
  /** The hand surface on the part. */
  surface: "indexTip" | "grip";

  /** How the part moves. */
  mechanism: IAutoMovieMotionHumanGrip.IMechanism;
}
