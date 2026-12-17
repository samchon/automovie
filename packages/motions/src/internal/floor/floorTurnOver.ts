import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanTurnOver,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { cutsFrom } from "./cutsFrom";
import { prepareFloorBase } from "./prepareFloorBase";
import { QUARTER } from "./turn-over/QUARTER";

/** Turns a lying body over where it lies, through the side it passes. */
export function floorTurnOver(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTurnOver>,
): ReturnType<typeof prepare> {
  const { to, via, on, hold, manner }: IAutoMovieMotionHumanTurnOver =
    context.params;
  const passes: boolean = to === "supine" || to === "prone";
  const side: IAutoMovieMotionHumanBase.IFloorStage<string> = {
    posture: via === "right" ? "lateralRight" : "lateralLeft",
    time: "side",
  };
  return prepare(context, {
    timing: {
      phases: [
        { name: "turning", length: { type: "range", range: QUARTER } },
        ...(passes
          ? [
              {
                name: "side",
                length: { type: "range" as const, range: QUARTER },
                event: false,
              },
            ]
          : []),
        { name: to, length: 0 },
        { name: "settled", length: hold ?? 0, still: true },
      ],
      manner,
    },
    operands: [
      AutoMovieMotionHumanBase.lieDown({
        start: "turning",
        route: [...(passes ? [side] : []), { posture: to, time: to }],
        on:
          on === undefined
            ? undefined
            : { type: "site", entity: on.prop, site: on.surface ?? "surface" },
      }),
    ],
    decisive: to,
    interrupts: cutsFrom("settled"),
  });
}

const prepare: ReturnType<typeof prepareFloorBase> = prepareFloorBase("lieDown");
