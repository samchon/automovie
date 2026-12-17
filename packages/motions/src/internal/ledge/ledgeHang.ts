import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import type { AutoMovieMotionHumanLedge } from "../../templates/locomotion/climbing/AutoMovieMotionHumanLedge";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { GRIP } from "./GRIP";
import { LEDGE_HANG_CUTS } from "./LEDGE_HANG_CUTS";

/** Bears the hanging body on both grips. */
export function ledgeHang(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanLedge.IHang>,
): ReturnType<typeof prepare> {
  const { grips }: AutoMovieMotionHumanLedge.IHang = context.params;
  return prepare(context, {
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
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"hanging">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"hanging">({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            { name: "hanging", length: { type: "parameter", name: "hold" }, fixed: true },
          ],
        },
      },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: {
        family: "ledgeHang",
        decisive: "hanging",
        interrupts: LEDGE_HANG_CUTS,
      },
    }));
