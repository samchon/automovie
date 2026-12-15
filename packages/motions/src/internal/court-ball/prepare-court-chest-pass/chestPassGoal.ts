import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanFrame,
} from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { CHEST_PASS_FRAME } from "./CHEST_PASS_FRAME";
import { CHEST_PASS_KEYS } from "./CHEST_PASS_KEYS";
import { CHEST_PASS_PALMS } from "./CHEST_PASS_PALMS";
import type { IChestPassGrip } from "./IChestPassGrip";

/** Place the ball's centre or a palm on the selected shoulder-relative key. */
export function chestPassGoal(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  radius: number,
  key: keyof typeof CHEST_PASS_KEYS,
  grip?: IChestPassGrip,
): IAutoMovieMotionHumanEffectorGoal {
  const { height, forward, spread } = CHEST_PASS_KEYS[key];
  const palm: IAutoMovieQuaternion = CHEST_PASS_PALMS[grip?.side ?? side][key === "strokeEnd"
    ? "follow"
    : "push"];
  return {
    effector:
      grip === undefined
        ? { type: "hand", side }
        : { type: "held", prop: grip.prop, site: "grip" },
    target: {
      type: "offset",
      of: CHEST_PASS_FRAME,
      transform: {
        position: AutoMovieMotionHumanFrame.armOffset(
          context, side, { x: grip === undefined ? spread : 0, y: height, z: forward }, grip === undefined ? radius : 0,
        ),
        rotation: grip === undefined ? palm : grip.rotation(palm),
      },
    },
    track: "live",
  };
}
