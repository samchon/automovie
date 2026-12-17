import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPartTrunkHead,
} from "@automovie/interface";

import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { HUMAN_KISS_TURN } from "./HUMAN_KISS_TURN";
import { HUMAN_KISS_TURNED } from "./HUMAN_KISS_TURNED";
import type { KissPhase } from "./KissPhase";

/** Lean the mouth onto a target for the contact, the head turned where noses would meet. */
export function bringMouth(
  { region, side }: IAutoMovieMotionHumanKiss.IParams,
  target: IAutoMovieMotionFrameTarget,
): IAutoMovieMotionHumanPartTrunkHead<KissPhase | "start" | "end"> {
  return AutoMovieMotionHumanTrunk.head<KissPhase | "start" | "end">({
    goal: {
      effector: { type: "head", point: "mouth" },
      target,
      align: "contact",
    },
    start: "start",
    time: "contact",
    holdEnd: "part",
    end: "end",
    lean: true,
    recourse: ["rise", "lower"],
    ...(HUMAN_KISS_TURNED.includes(region)
      ? { turn: side === "left" ? HUMAN_KISS_TURN : -HUMAN_KISS_TURN }
      : {}),
  });
}
