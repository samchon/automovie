import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanPartFlight,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { AutoMovieMotionHumanAerial } from "../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import { JUMP_PUSH_DESCENT } from "../jump/JUMP_PUSH_DESCENT";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { aerialCourse } from "./aerialCourse";

/** Pushes off both feet and turns through the air onto the spot. */
export function aerialSalto(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanAerial.ISalto>,
): ReturnType<typeof prepare> {
  const { push, depth, arms, to, somersaults, twists, axis, shape }:
    AutoMovieMotionHumanAerial.ISalto = context.params;
  const launch: IAutoMovieMotionHumanFlightCourse = aerialCourse(context.params);
  const turn: IAutoMovieMotionHumanPartFlight<"flight" | "end"> =
    AutoMovieMotionHumanFlight.rotate({
      start: "flight",
      end: "end",
      launch,
      land: to,
      turns: { somersaults, twists, axis },
      shape,
    });
  return prepare(context, {
    timing: {
      phases: [
        { name: "push", length: push, event: false },
        { name: "flight", length: { type: "operation", operation: turn } },
      ],
      names: { end: "touchdown" },
    },
    operands: [
      AutoMovieMotionHumanFlight.takeoff({
        start: "start", time: "flight", feet: "both", launch, depth, arms,
        descent: JUMP_PUSH_DESCENT,
      }),
      turn,
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"push" | "flight", "touchdown">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"push" | "flight", "touchdown">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "flightTakeoff", index: 0 },
      parts: [{ type: "input", operation: "flight", index: 1, over: [0] }],
      policy: { decisive: "takeoff" },
    }));
