import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanChestTrap,
  IAutoMovieMotionHumanPartCustodyStrike,
  IAutoMovieMotionHumanPartTrunkLean,
} from "@automovie/interface";

import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { CHEST_TRAP } from "./CHEST_TRAP";

/** Prepare the planted trunk contact and the ball's deflection together. */
export function prepareChestTrap(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanChestTrap>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const p: IAutoMovieMotionHumanChestTrap = context.params;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  for (const axis of ["impact", "recovery"] as const) {
    const timing: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      p[axis],
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "s",
      },
    );
    if (!timing.success) return timing;
  }
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"prepare" | "trap", "relax">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "prepare", length: p.impact, fixed: true },
        { name: "trap", length: p.recovery, fixed: true },
      ],
      names: { end: "relax" },
    },
  );
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  // The lean's goal and the deflection share one effector.
  const effector: { readonly type: "chest" } = { type: "chest" };
  // Each operand is read only when the composition reaches it.
  const prepared: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = CHEST_TRAP(context, {
    clocks: [phases],
    operands: [
      {
        type: "trunkLean",
        get props(): IAutoMovieMotionHumanPartTrunkLean<"prepare" | "trap" | "relax" | "start" | "end">["props"] {
          return {
            start: "start",
            end: "end",
            rise: p.impact,
            fall: p.recovery,
            within: [
              {
                effector,
                target: {
                  type: "world",
                  transform: {
                    position: p.point,
                    rotation: AutoMovieCoreQuaternion.identity(),
                  },
                },
              },
            ],
          };
        },
      } satisfies IAutoMovieMotionHumanPartTrunkLean<"prepare" | "trap" | "relax" | "start" | "end">,
      {
        type: "custodyStrike",
        get props(): IAutoMovieMotionHumanPartCustodyStrike<"prepare" | "trap" | "relax" | "start" | "end">["props"] {
          return {
            prop: p.ball,
            effector,
            time: "trap",
            aim: { type: "deflect", restitution: 0 },
            contact: "sphere",
          };
        },
      } satisfies IAutoMovieMotionHumanPartCustodyStrike<"prepare" | "trap" | "relax" | "start" | "end">,
    ],
  });
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
