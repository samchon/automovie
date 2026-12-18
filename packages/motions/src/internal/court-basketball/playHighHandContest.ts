import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { defineHumanCuts } from "../action-cuts/defineHumanCuts";
import { performLayered } from "../layered-action/performLayered";
import { floorPoint } from "../locomotion/floorPoint";
import { SIDES } from "../reference-frames/SIDES";
import { contestElbow } from "./contestElbow";
import { contestPalm } from "./contestPalm";

/** Raise both palms from a crouch and hold them high. */
export function playHighHandContest(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanBallSport.IParams, "at" | "manner">
  >,
): ReturnType<typeof performLayered> {
  const { at, manner } = context.params;
  return performLayered<
    | "start"
    | "preparation"
    | "ready"
    | "strokeStart"
    | "stroke"
    | "strokeEnd"
    | "relax"
    | "end"
  >(context, {
    decisive: "stroke",
    interrupts: CONTEST_CUTS,
    timing: {
      phases: [
        { name: "preparation", length: 0.34, event: false },
        { name: "ready", length: 0, still: true },
        { name: "strokeStart", length: 0.55 },
        { name: "stroke", length: 0.22 },
        { name: "strokeEnd", length: 0.24, still: true },
        { name: "relax", length: 0.34 },
      ],
      ...(manner === undefined ? {} : { manner }),
    },
    body: [
      AutoMovieMotionHumanTrunk.crouch({
        start: "start",
        end: "end",
        rise: { start: "start", end: "ready" },
        fall: { start: "relax", end: "end" },
        depth: { shares: { stature: 0.05 } },
        pitch: 7,
      }),
    ],
    limbs: [
      ...(at === undefined
        ? []
        : [
            AutoMovieMotionHumanLook.at<"start" | "end">({
              target: floorPoint(at),
              recruit: "head",
              track: "frozen",
              start: "start",
              end: "end",
            }),
          ]),
      ...SIDES.map((side) =>
        AutoMovieMotionHumanReach.arm<"ready" | "stroke" | "relax" | "end">({
          side,
          shape: "flat",
          recourse: [],
          elbow: contestElbow(side, { x: 0.35, y: -0.25, z: 0.15 }),
          stages: [
            {
              type: "goal",
              goal: contestPalm(side, 0.34, 0.175),
              start: "ready",
            },
            {
              type: "goal",
              goal: contestPalm(side, 0.73, 0.21),
              start: "stroke",
              end: "relax",
            },
          ],
          back: "end",
        }),
      ),
    ],
  });
}

const CONTEST_CUTS: IAutoMovieMotionHumanBinding["interrupts"] =
  defineHumanCuts({
    rows: [
      { target: "stageCatch", window: "fromStroke", blend: "smooth" },
      { target: "any", window: "fromRelax", blend: "smooth" },
    ],
  });
