import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindowPropSupport,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightRebound,
  IAutoMovieMotionHumanPartFlight,
  IAutoMovieMotionHumanPartFlightTakeoff,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../primitives/compiler/AutoMovieMotionCompiler";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import type { AutoMovieMotionHumanApparatus } from "../../templates/activity/exercise/AutoMovieMotionHumanApparatus";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { prepareBuiltinMotion } from "../motion-compiler/prepareBuiltinMotion";

/** Repeats a push into the bed and a flight back onto it, then lands and stands. */
export function apparatusTrampolineBounce(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanApparatus.ITrampolineBounce>,
): ReturnType<typeof prepare> {
  const { bed, stiffness, keep, push, apex, count, seconds }: AutoMovieMotionHumanApparatus.ITrampolineBounce =
    context.params;
  const support: IAutoMovieMotionHumanContactWindowPropSupport = {
    kind: "prop",
    subject: bed.entity,
  };
  const give: IAutoMovieMotionHumanFlight.IBedSpring = {
    type: "spring",
    ...stiffness,
  };
  const launch: IAutoMovieMotionHumanFlightRebound = {
    type: "rebound",
    keep,
    push,
    apex,
  };
  const bounces: readonly IBounce[] = Array.from({ length: count }, (_, index) => {
    const start: string = `push${index + 1}`;
    const time: string = `flight${index + 1}`;
    return {
      push: AutoMovieMotionHumanFlight.takeoff<string>({
        start,
        time,
        feet: "both",
        support,
        give,
        launch,
      }),
      flight: AutoMovieMotionHumanFlight.arc<string>({
        start: time,
        end: index + 1 === count ? "land" : `push${index + 2}`,
        launch,
        land: bed,
        landing: "feet",
      }),
    };
  });
  return prepare(context, {
    timing: {
      phases: [
        ...bounces.flatMap(({ push, flight }, index): IAutoMovieMotionHumanPhases.IPhase[] => [
          { name: `push${index + 1}`, length: { type: "operation", operation: push }, event: false },
          { name: `flight${index + 1}`, length: { type: "operation", operation: flight }, event: false },
        ]),
        { name: "land", length: { type: "at", time: seconds }, event: false },
      ],
      names: { end: "relax" },
    },
    operands: [bounces[0]!.push],
    groups: [
      [
        bounces[0]!.flight,
        ...bounces.slice(1).flatMap(({ push, flight }) => [push, flight]),
        AutoMovieMotionHumanFlight.land<string>({
          time: "land",
          end: "end",
          feet: "both",
          on: support,
          give,
        }),
      ],
    ],
  });
}

/** One push into the bed and the flight it throws. */
interface IBounce {
  /** The push. */
  push: IAutoMovieMotionHumanPartFlightTakeoff<string>;

  /** The flight. */
  flight: IAutoMovieMotionHumanPartFlight<string>;
}

const prepare: ReturnType<typeof prepareBuiltinMotion<string, "relax">> =
  prepareBuiltinMotion(() =>
    AutoMovieMotionCompiler.human<string, "relax">({
      type: "human",
      timing: { type: "input" },
      base: { type: "input", operation: "flightTakeoff", index: 0 },
      parts: [{ type: "inputs", index: 0, over: [0], chained: true }],
      policy: {
        family: "trampolineBounce",
        decisive: "relax",
        interrupts: defineHumanCuts({
          rows: [
            {
              target: "stand",
              window: "fromRelax",
              keep: ["stanceFoot"],
              blend: "smooth",
            },
            {
              target: "trampolineBounce",
              window: "fromRelax",
              keep: ["stanceFoot"],
              blend: "smooth",
            },
          ],
        }),
      },
    }));
