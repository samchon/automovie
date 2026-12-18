import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanLieDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { LIE_DOWN_STAGE } from "./LIE_DOWN_STAGE";
import { lieDownRoutes } from "./lieDownRoutes";
import { prepareFloorBase } from "./prepareFloorBase";

/** Goes down through the postures that lead to the position and holds it. */
export function floorLieDown(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLieDown.IParams>,
  kind: IAutoMovieMotionHumanLieDown.Position = context.params.kind ?? "supine",
  hold: number = context.params.hold ?? 2,
): ReturnType<typeof prepare> {
  const route: readonly (readonly [IAutoMovieMotionHumanBase.FloorPosture, string])[] =
    context.params.from === "low"
      ? lieDownRoutes[kind].filter(([posture]) => posture !== "kneel")
      : lieDownRoutes[kind];
  return prepare(context, {
    timing: {
      phases: [
        { name: "getDown", length: { type: "range", range: LIE_DOWN_STAGE } },
        ...route.map(([, name], index: number) =>
          index === route.length - 1
            ? { name, length: 0 }
            : { name, length: { type: "range" as const, range: LIE_DOWN_STAGE } },
        ),
        { name: "settled", length: hold, still: true },
      ],
      manner: context.params.manner,
    },
    operands: [
      AutoMovieMotionHumanBase.lieDown({
        start: "getDown",
        route: route.map(([posture, time]) => ({ posture, time })),
      }),
    ],
    decisive: "settled",
    interrupts: defineHumanCuts({
      rows: [
        { target: "crawl", window: { start: "settled", end: 1 }, blend: 0.4 },
        ...(kind === "prone"
          ? [
              {
                target: "getUp" as const,
                window: { start: "settled", end: 1 },
                blend: "deliberate" as const,
              },
            ]
          : []),
      ],
    }),
  });
}

const prepare: ReturnType<typeof prepareFloorBase> = prepareFloorBase("lieDown");
