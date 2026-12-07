import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanLedge } from "../../climbing/AutoMovieMotionHumanLedge";
import { GRIP } from "./GRIP";
import { OTHER_SIDE } from "./OTHER_SIDE";
import type { ShimmyInstant } from "./ShimmyInstant";

/**
 * Shimmy one grip pair along a ledge from an existing hang.
 */
export function ledgeShimmy(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLedge.IShimmy>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["hanging"]);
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
  const phases: IAutoMovieMotionHumanPhases<ShimmyInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "shift", length: shift, event: false, fixed: true },
        { name: "leadRelease", length: leadReach, fixed: true },
        { name: "leadGrip", length: transfer, fixed: true },
        { name: "followRelease", length: followReach, fixed: true },
        { name: "arrived", length: hold, fixed: true },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases,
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
    }),
    parts: [],
    family: "ledgeShimmy",
    decisive: "arrived",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "ledgeHang", window: { start: "arrived", end: 1 } },
        { target: "ledgeShimmy", window: { start: "arrived", end: 1 } },
        { target: "mantle", window: { start: "arrived", end: 1 } },
        { target: "climbUp", window: { start: "arrived", end: 1 } },
        { target: "dropDown", window: { start: "arrived", end: 1 } },
      ],
    }),
  });
}
