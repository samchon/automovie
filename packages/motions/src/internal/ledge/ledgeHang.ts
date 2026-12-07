import type {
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

/**
 * Hold an existing two-handed ledge hang.
 */
export function ledgeHang(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLedge.IHang>,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["hanging"]);
  const { grips, hold }: AutoMovieMotionHumanLedge.IHang = context.params;
  const phases: IAutoMovieMotionHumanPhases<"start" | "hanging" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "hanging", length: hold, fixed: true }],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases,
      contacts: [
        { effector: GRIP.left, target: grips.left, kind: "grip" },
        { effector: GRIP.right, target: grips.right, kind: "grip" },
      ],
      balance: "free",
      ends: "hanging",
    }),
    parts: [],
    family: "ledgeHang",
    decisive: "hanging",
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: "ledgeShimmy", window: { start: "hanging", end: 1 } },
        { target: "mantle", window: { start: "hanging", end: 1 } },
        { target: "climbUp", window: { start: "hanging", end: 1 } },
        { target: "dropDown", window: { start: "hanging", end: 1 } },
      ],
    }),
  });
}
