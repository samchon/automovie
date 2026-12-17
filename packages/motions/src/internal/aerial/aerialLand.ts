import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { AutoMovieMotionHumanAerial } from "../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Absorbs the touchdown over the recovery. */
export function aerialLand(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanAerial.ILand>,
): ReturnType<typeof prepare> {
  const { feet, on, depth }: AutoMovieMotionHumanAerial.ILand = context.params;
  return prepare(context, {
    operands: [
      AutoMovieMotionHumanFlight.land<"start" | "end">({
        time: "start", end: "end", feet: feet ?? "both", on, depth,
      }),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"absorb">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"absorb">({
      type: "human",
      timing: {
        type: "sequence",
        props: {
          phases: [
            { name: "absorb", length: { type: "parameter", name: "recover" }, event: false },
          ],
        },
      },
      base: { type: "input", operation: "flightLand", index: 0 },
      parts: [],
      policy: { decisive: "touchdown" },
    }));
