import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLogRoll,
  IAutoMovieMotionHumanPartTumble,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { HALF } from "../floor-support/travel/HALF";
import { LOG_SHAPE } from "./LOG_SHAPE";
import { cutsFrom } from "./cutsFrom";
import { prepareFloorBase } from "./prepareFloorBase";

/** Rolls a straight lying body toward a side by half turns or to a place. */
export function floorLogRoll(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLogRoll>,
): ReturnType<typeof prepare> {
  const p: IAutoMovieMotionHumanLogRoll = context.params;
  const roll: IAutoMovieMotionHumanPartTumble<"rolling" | "rolled"> =
    AutoMovieMotionHumanBase.tumble({
      axis: "long",
      turns:
        p.type === "to"
          ? { to: p.to, ends: p.end }
          : (p.toward === "left" ? p.halfTurns : -p.halfTurns) / 2,
      start: "rolling",
      end: "rolled",
      posture: LOG_SHAPE,
    });
  return prepare(context, {
    timing: {
      phases: [
        {
          name: "rolling",
          length:
            p.type === "to"
              ? { type: "operation", operation: roll }
              : { type: "range", range: HALF, share: p.halfTurns },
        },
        { name: "rolled", length: 0 },
        { name: "settled", length: 0, still: true },
      ],
      manner: p.manner,
    },
    operands: [roll],
    decisive: "rolled",
    interrupts: cutsFrom("settled"),
  });
}

const prepare: ReturnType<typeof prepareFloorBase> = prepareFloorBase("tumble");
