import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { APPARATUS_SUPPORT } from "./APPARATUS_SUPPORT";
import type { IApparatusSupport } from "./IApparatusSupport";

type Phase = "approach" | "supported" | "held";

/** Settles onto two fixed contacts and keeps them. */
export function apparatusHold(
  context: IAutoMovieMotionHumanActionContext<Omit<AutoMovieMotionHumanApparatus.IHold, "apparatus">>,
  apparatus: AutoMovieMotionHumanApparatus.Apparatus,
): ReturnType<typeof prepare> {
  const { left, right, prefer }: Omit<AutoMovieMotionHumanApparatus.IHold, "apparatus"> =
    context.params;
  const { effector, kind, ends, interrupts }: IApparatusSupport =
    APPARATUS_SUPPORT[apparatus];
  const sides: Record<AutoMovieHumanSide, AutoMovieMotionHumanApparatus.Target> =
    { left, right };
  return prepare(context, {
    operands: [
      AutoMovieMotionHumanBase.support<"supported">({
        contacts: (["left", "right"] as const).map((side) => ({
          effector: { type: effector, side },
          target: sides[side],
          kind,
          start: "supported",
        })),
        keys:
          prefer === undefined
            ? undefined
            : [{ time: "supported", posture: { ...prefer, yaw: 0, lift: 0 } }],
        balance: "free",
        ends,
      }),
    ],
    interrupts,
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<Phase>> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<Phase>({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            { name: "approach", length: { type: "parameter", name: "approach" }, fixed: true, event: false },
            { name: "supported", length: { type: "parameter", name: "hold" }, fixed: true },
            { name: "held", length: 0 },
          ],
        },
      },
      base: { type: "input", operation: "support", index: 0 },
      parts: [],
      policy: { decisive: "supported" },
    }));
