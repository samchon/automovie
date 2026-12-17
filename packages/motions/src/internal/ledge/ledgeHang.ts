import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { AutoMovieMotionHumanLedge } from "../../templates/locomotion/climbing/AutoMovieMotionHumanLedge";
import { GRIP } from "./GRIP";
import { LEDGE_HANG_CUTS } from "./LEDGE_HANG_CUTS";
import { prepareLedgeHang } from "./prepareLedgeHang";
import { prepareLedgePhases } from "./prepareLedgePhases";

/**
 * Hold an existing two-handed ledge hang.
 */
export function ledgeHang(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLedge.IHang>,
): ReturnType<typeof prepareLedgeHang> {
  const { grips, hold }: AutoMovieMotionHumanLedge.IHang = context.params;
  const clock: ReturnType<typeof prepareLedgePhases<"hanging">> = prepareLedgePhases(
    context,
    {
      phases: [{ name: "hanging", length: hold, fixed: true }],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<"start" | "hanging" | "end"> = clock.value;
  const prepared: ReturnType<typeof prepareLedgeHang> = prepareLedgeHang(
    context,
    {
      clocks: [phases],
      operands: [
        {
          type: "support",
          props: {
            contacts: [
              { effector: GRIP.left, target: grips.left, kind: "grip" },
              { effector: GRIP.right, target: grips.right, kind: "grip" },
            ],
            balance: "free",
            ends: "hanging",
          },
        },
      ],
      interrupts: LEDGE_HANG_CUTS,
    },
  );
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
