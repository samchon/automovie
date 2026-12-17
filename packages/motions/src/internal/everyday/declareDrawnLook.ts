import type {
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPartLookAt,
  IAutoMovieMotionHumanTimedOperation,
} from "@automovie/interface";

import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { declareHumanTargetFrame } from "../reference-frames/declareHumanTargetFrame";
import { LOOK_HOLD } from "./LOOK_HOLD";

/**
 * State a look as the wait for its cue, the turn and the dwell on the target.
 *
 * An action without a cue turns at once. The dwell lasts until `duration`, or as
 * long as the performer's own look when the author states none. A `field` in
 * degrees refuses a target the performer cannot see without a cue.
 */
export function declareDrawnLook({
  target,
  recruit,
  cue,
  duration,
  field,
}: IAutoMovieMotionHumanLook.IParams & {
  field?: number;
}): IAutoMovieMotionHumanTimedOperation<
  "react" | "turn" | "track",
  IAutoMovieMotionHumanPartLookAt<"turn" | "end">
> {
  const operation: IAutoMovieMotionHumanPartLookAt<"turn" | "end"> = {
    type: "lookAt",
    props: {
      target: declareHumanTargetFrame(target),
      recruit: recruit ?? "auto",
      ...(cue === undefined ? { field } : { cue }),
      track: "live",
      // The look is the whole performance, so both arms hang beside the turn.
      hanging: ["left", "right"],
      start: "turn",
      end: "end",
      fall: 0,
    },
  };
  return {
    clock: {
      phases: [
        ...(cue === undefined
          ? []
          : [
              {
                name: "react" as const,
                length: AutoMovieMotionHumanVariation.reaction({
                  sense: cue === "signal" ? "heard" : "seen",
                }),
                fixed: true,
                event: false,
              },
            ]),
        {
          name: "turn",
          length: { type: "operation", operation, end: "settled" },
          fixed: true,
          event: false,
        },
        {
          name: "track",
          length:
            duration === undefined
              ? { type: "range", range: LOOK_HOLD }
              : { type: "at", time: duration },
          fixed: true,
          event: false,
        },
      ],
    },
    operation,
  };
}
