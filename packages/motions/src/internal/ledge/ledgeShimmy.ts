import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanLedge } from "../../templates/locomotion/climbing/AutoMovieMotionHumanLedge";
import { GRIP } from "./GRIP";
import { LEDGE_SHIMMY_CUTS } from "./LEDGE_SHIMMY_CUTS";
import { OTHER_SIDE } from "./OTHER_SIDE";
import type { ShimmyInstant } from "./ShimmyInstant";
import { prepareLedgePhases } from "./prepareLedgePhases";
import { prepareLedgeShimmy } from "./prepareLedgeShimmy";

/**
 * Shimmy one grip pair along a ledge from an existing hang.
 */
export function ledgeShimmy(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLedge.IShimmy>,
): ReturnType<typeof prepareLedgeShimmy> {
  const {
    grips,
    next,
    lead,
    shift,
    leadReach,
    transfer,
    followReach,
    hold,
  }: AutoMovieMotionHumanLedge.IShimmy = context.params;
  const follow: AutoMovieHumanSide = OTHER_SIDE[lead];
  const clock: ReturnType<typeof prepareLedgePhases<ShimmyInstant>> = prepareLedgePhases<ShimmyInstant>(
    context,
    {
      phases: [
        { name: "shift", length: shift, event: false, fixed: true },
        { name: "leadRelease", length: leadReach, fixed: true },
        { name: "leadGrip", length: transfer, fixed: true },
        { name: "followRelease", length: followReach, fixed: true },
        { name: "arrived", length: hold, fixed: true },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<ShimmyInstant> = clock.value;
  const prepared: ReturnType<typeof prepareLedgeShimmy> = prepareLedgeShimmy(
    context,
    {
      clocks: [phases],
      operands: [
        {
          type: "support",
          props: {
            contacts: [
              {
                effector: GRIP[lead],
                target: grips[lead],
                kind: "grip",
                end: "leadRelease",
              },
              {
                effector: GRIP[follow],
                target: grips[follow],
                kind: "grip",
                end: "followRelease",
              },
              {
                effector: GRIP[lead],
                target: next[lead],
                kind: "grip",
                start: "leadGrip",
              },
              {
                effector: GRIP[follow],
                target: next[follow],
                kind: "grip",
                start: "arrived",
              },
            ],
            balance: "free",
            ends: "hanging",
          },
        },
      ],
      interrupts: LEDGE_SHIMMY_CUTS,
    },
  );
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
