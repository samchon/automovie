import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartLookAt,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartTrunkCrouch,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import type {
  AutoMovieMotionHumanAuthoring,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanFrame,
} from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import {
  AutoMovieMotionHumanCut,
} from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import {
  AutoMovieMotionHumanPhases,
} from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { SIDES } from "../reference-frames/SIDES";
import { COURT_CONTEST_CUTS } from "./COURT_CONTEST_CUTS";
import type {
  ContestInstant,
} from "./prepare-high-hand-contest/ContestInstant";
import { contestPalm } from "./prepare-high-hand-contest/contestPalm";
import { prepareContest } from "./prepare-high-hand-contest/prepareContest";

/** Raise and settle both palms above a crouched entry stance. */
export function prepareHighHandContest(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanBallSport.IParams, "at" | "manner">
  >,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { at, manner } = context.params;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<ContestInstant>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "preparation", length: 0.34, event: false },
        { name: "ready", length: 0, still: true },
        { name: "strokeStart", length: 0.55 },
        { name: "stroke", length: 0.22 },
        { name: "strokeEnd", length: 0.24, still: true },
        { name: "relax", length: 0.34 },
      ],
      manner,
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<ContestInstant> = clock.value;
  // Each operand is read only when the composition reaches it.
  const operands: IAutoMovieMotionHumanOperand<ContestInstant>[] = [
    {
      type: "trunkCrouch",
      get props(): IAutoMovieMotionHumanPartTrunkCrouch<ContestInstant>["props"] {
        return {
          start: "start",
          end: "end",
          rise: phases.time("ready"),
          fall: AutoMovieMotionHumanPhases.span(phases, "relax", "end"),
          depth: AutoMovieMotionHumanFrame.distance(context, "stature", 0.05),
          pitch: 7,
        };
      },
    },
    ...SIDES.map(
      (
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanPartReachArm<ContestInstant> => ({
        type: "reachArm",
        get props(): IAutoMovieMotionHumanPartReachArm<ContestInstant>["props"] {
          return {
            side,
            shape: "flat",
            recourse: [],
            elbow: {
              type: "pole",
              target: {
                type: "offset",
                of: { type: "place", name: "shoulder", side },
                transform: {
                  position: AutoMovieMotionHumanFrame.armOffset(context, side, {
                    x: 0.35,
                    y: -0.25,
                    z: 0.15,
                  }),
                  rotation: AutoMovieCoreQuaternion.identity(),
                },
              },
            },
            stages: [
              {
                type: "goal",
                goal: contestPalm(context, side, 0.34, 0.175),
                start: "ready",
              },
              {
                type: "goal",
                goal: contestPalm(context, side, 0.73, 0.21),
                start: "stroke",
                end: "relax",
              },
            ],
            back: "end",
          };
        },
      }),
    ),
    ...(at === undefined
      ? []
      : [
          {
            type: "lookAt",
            get props(): IAutoMovieMotionHumanPartLookAt<ContestInstant>["props"] {
              return {
                start: "start",
                end: "end",
                target: {
                  type: "world",
                  transform: {
                    position: at,
                    rotation: AutoMovieCoreQuaternion.identity(),
                  },
                },
                recruit: "head",
                track: "frozen",
              };
            },
          } satisfies IAutoMovieMotionHumanPartLookAt<ContestInstant>,
        ]),
  ];
  return withContactWarnings(
    prepareContest[at === undefined ? 0 : 1]!(context, {
      clocks: [phases],
      operands,
      get interrupts(): IAutoMovieMotionHumanPreparedCuts {
        return {
          ...COURT_CONTEST_CUTS,
          // Let any follow-up action cut from `relax` so chained athletic beats
          // flow directly from the contested pose without dropping back to rest.
          any: [
            {
              window: { start: "relax", end: 1 },
              kind: "inertialize",
              entry: 0,
              blend: AutoMovieMotionHumanCut.blend("smooth"),
            },
          ],
        };
      },
    }),
    clock,
  );
}
