import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlightCourse,
  IAutoMovieMotionHumanPartFlight,
  IAutoMovieMotionHumanPlatformDive,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanWater } from "../../primitives/human/perform/AutoMovieMotionHumanWater";
import { JUMP_PUSH_DESCENT } from "../jump/JUMP_PUSH_DESCENT";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";
import { aerialCourse } from "./aerialCourse";

/** Pushes off a platform, meets the water hands first and stops below it. */
export function aerialPlatformDive(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlatformDive.IParams>,
): ReturnType<typeof prepare> {
  const { support, water, push, depth, shape, lineup, stop }:
    IAutoMovieMotionHumanPlatformDive.IParams = context.params;
  const launch: IAutoMovieMotionHumanFlightCourse = aerialCourse(context.params);
  const flight: IAutoMovieMotionHumanPartFlight<"flight" | "waterEntry"> =
    AutoMovieMotionHumanFlight.arc({
      start: "flight",
      end: "waterEntry",
      launch,
      land: {
        type: "world",
        transform: {
          position: { x: 0, y: water, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      landing: "hands",
      landingPlacement: "height",
      arrival: { shape, held: lineup },
    });
  return prepare(context, {
    timing: {
      phases: [
        { name: "push", length: push, event: false },
        { name: "flight", length: { type: "operation", operation: flight }, event: false },
        { name: "waterEntry", length: stop, fixed: true },
      ],
    },
    operands: [
      AutoMovieMotionHumanFlight.takeoff({
        start: "start", time: "flight", feet: "both", support, launch, depth,
        descent: JUMP_PUSH_DESCENT,
      }),
      flight,
      AutoMovieMotionHumanWater.immersed({
        water: { surface: water }, start: "waterEntry", end: "end", stop: true,
      }),
    ],
  });
}

const prepare: ReturnType<typeof prepareBuiltinMotion<"push" | "flight" | "waterEntry">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<"push" | "flight" | "waterEntry">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "flightTakeoff", index: 0 },
      parts: [
        { type: "input", operation: "flight", index: 1, over: [0] },
        { type: "input", operation: "immersed", index: 2, over: [0, 1] },
      ],
      policy: { decisive: "waterEntry" },
    }));
