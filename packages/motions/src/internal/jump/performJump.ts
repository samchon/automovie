import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanJump,
  IAutoMovieMotionHumanPartFlight,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { floorPoint } from "../locomotion/floorPoint";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { JUMP_ABSORB } from "./JUMP_ABSORB";
import { JUMP_AIRBORNE_ARCH } from "./JUMP_AIRBORNE_ARCH";
import { JUMP_APEX_BASE } from "./JUMP_APEX_BASE";
import { JUMP_APEX_PER_LENGTH } from "./JUMP_APEX_PER_LENGTH";
import { JUMP_PUSH } from "./JUMP_PUSH";
import { JUMP_PUSH_HEEL } from "./JUMP_PUSH_HEEL";
import { JUMP_RISE } from "./JUMP_RISE";
import { declareJumpTurns } from "./declareJumpTurns";

/** Push off one foot, fly to the mark, land on both feet and stand. */
export function performJump(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanJump.IParams>,
): ReturnType<typeof prepare> {
  const { to, on, apex, rotation, manner }: IAutoMovieMotionHumanJump.IParams =
    context.params;
  const mark: IAutoMovieMotionFrameTarget = floorPoint(to);
  const launch: IAutoMovieMotionHumanFlightCourse = {
    type: "course",
    start: "support",
    end: mark,
    apex: apex ?? {
      type: "travel",
      hipHeight: JUMP_APEX_BASE,
      share: JUMP_APEX_PER_LENGTH,
    },
  };
  const course: Omit<
    IAutoMovieMotionHumanFlight.IAirborne<"flight" | "absorb">,
    "turns" | "shape"
  > = {
    start: "flight",
    end: "absorb",
    launch,
    land: mark,
    landing: "feet",
    lift: JUMP_AIRBORNE_ARCH,
  };
  const flight: IAutoMovieMotionHumanPartFlight<"flight" | "absorb"> =
    rotation === undefined
      ? AutoMovieMotionHumanFlight.arc(course)
      : AutoMovieMotionHumanFlight.rotate({
          ...course,
          turns: declareJumpTurns(rotation),
          shape: "straight",
        });
  return prepare(context, {
    timing: {
      phases: [
        {
          name: "push",
          length: { type: "range", range: JUMP_PUSH },
          event: false,
        },
        {
          name: "flight",
          length: { type: "operation", operation: flight },
          fixed: true,
          event: false,
        },
        {
          name: "absorb",
          length: { type: "range", range: JUMP_ABSORB },
          event: false,
        },
        {
          name: "rise",
          length: { type: "range", range: JUMP_RISE },
          event: false,
        },
      ],
      names: { end: "settled" },
      manner,
    },
    operands: [
      AutoMovieMotionHumanFlight.takeoff({
        start: "start",
        time: "flight",
        feet: { type: "stance", foot: "rear" },
        launch,
        heel: JUMP_PUSH_HEEL,
      }),
      flight,
      AutoMovieMotionHumanFlight.land<"absorb" | "end">({
        time: "absorb",
        end: "end",
        feet: "both",
        on: on === undefined ? undefined : { kind: "prop", subject: on },
      }),
    ],
  });
}

const prepare: ReturnType<
  typeof prepareBuiltinMotion<"push" | "flight" | "absorb" | "rise", "settled">
> = prepareBuiltinMotion(() =>
  AutoMovieMotionCompiler.human<
    "push" | "flight" | "absorb" | "rise",
    "settled"
  >({
    type: "human",
    timing: { type: "input" },
    base: { type: "input", operation: "flightTakeoff", index: 0 },
    parts: [
      { type: "input", operation: "flight", index: 1, over: [0] },
      { type: "input", operation: "flightLand", index: 2, over: [0, 1] },
    ],
    policy: { decisive: "takeoff" },
  }),
);
