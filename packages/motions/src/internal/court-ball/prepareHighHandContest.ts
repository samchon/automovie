import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../authoring/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { COURT_CONTEST_CUTS } from "./COURT_CONTEST_CUTS";

/** Raise and settle both palms above a crouched entry stance. */
export function prepareHighHandContest(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanBallSport.IParams, "at" | "manner">
  >,
): IAutoMovieMotionHumanPrepared {
  const { at, manner } = context.params;
  const phases: IAutoMovieMotionHumanPhases<ContestInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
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
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const crouch: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      phases,
      start: "start",
      end: "end",
      rise: phases.time("ready"),
      fall: AutoMovieMotionHumanPhases.span(phases, "relax", "end"),
      depth: AutoMovieMotionHumanFrame.distance(context, "stature", 0.05),
      pitch: 7,
    });
  const crouched: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base, crouch]);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      crouch,
      ...(["left", "right"] as const).map(
        (side: AutoMovieHumanSide): IAutoMovieMotionHumanPreparedPart =>
          AutoMovieMotionHumanReach.arm(crouched, {
            phases,
            side,
            shape: "flat",
            recourse: [],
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
          }),
      ),
      ...(at === undefined
        ? []
        : [
            {
              ...AutoMovieMotionHumanLook.at(crouched, {
                phases,
                start: "start",
                end: "end",
                target: {
                  type: "world",
                  transform: {
                    position: at,
                    rotation: AutoMovieEngineQuaternion.identity(),
                  },
                },
                recruit: "head",
                track: "frozen",
              }),
              events: [],
            },
          ]),
    ],
    decisive: "stroke",
    interrupts: COURT_CONTEST_CUTS,
  });
}

/** The planned phases of a planted high-hand contest. */
type ContestInstant =
  | "start"
  | "preparation"
  | "ready"
  | "strokeStart"
  | "stroke"
  | "strokeEnd"
  | "relax"
  | "end";

/** A half turn about the Y–Z bisector maps palm +Y forward and finger +Z up. */
const CONTEST_PALM: IAutoMovieQuaternion = {
  x: 0,
  y: Math.SQRT1_2,
  z: Math.SQRT1_2,
  w: 0,
};

/** Set a palm just outside, above and ahead of its own shoulder. */
function contestPalm(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  height: number,
  forward: number,
): IAutoMovieMotionHumanEffectorGoal {
  return {
    effector: { type: "hand", side },
    target: {
      type: "offset",
      of: { type: "place", name: "shoulder", side },
      transform: {
        position: AutoMovieMotionHumanFrame.armOffset(context, side, {
          x: 0.1,
          y: height,
          z: forward,
        }),
        rotation: CONTEST_PALM,
      },
    },
    track: "live",
  };
}
