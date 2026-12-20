import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMat } from "../../../templates/activity/exercise/AutoMovieMotionHumanMat";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Floor work on staged stations: a burpee comes down onto its palms and toes and
 * jumps back up to stand, and a held floor pose bears on both palms and both
 * feet to its end.
 */
export function floorStationFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "floor-burpee",
      location: { file: "packages/motions/src/executable/cases/feature/floorStationFeatures.ts", line: 19, column: 7 },
      performers: [PERFORMER],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "burpee",
        location: { file: "packages/motions/src/executable/cases/feature/floorStationFeatures.ts", line: 23, column: 9 },
        ...AutoMovieMotionHumanMat.burpee({
          count: 1,
          palms: PALMS,
          toes: TOES,
          floor: station(0, 0),
          footLift: 0.1,
          crouch: { pitch: 30, roll: 0, joints: {} },
          plank: { pitch: 75, roll: 0, joints: {} },
          bottom: { pitch: 88, roll: 0, joints: {} },
          timing: {
            enter: 1,
            stretch: 0.6,
            lower: 1,
            hold: 0.2,
            press: 1,
            tuck: 0.6,
            drive: 0.3,
            fly: 0.4,
            absorb: 0.3,
            return: 0.6,
          },
        }),
      }),
      promises: [
        { type: "order", instants: ["takeoff1", "landed1"] },
        {
          type: "height",
          bones: ["leftFoot", "rightFoot"],
          during: { type: "at", instants: ["takeoff1"] },
        },
        { type: "end", base: "standing" },
      ],
    },
    ...(["plank", "downwardDog"] as const).map(
      (kind): IMotionFeatureCase => ({
        name: `floor-hold-${kind}`,
        location: { file: "packages/motions/src/executable/cases/feature/floorStationFeatures.ts", line: 60, column: 9 },
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "hold",
          location: { file: "packages/motions/src/executable/cases/feature/floorStationFeatures.ts", line: 64, column: 11 },
          ...AutoMovieMotionHumanWorkout.floorHold({
            kind,
            palms: PALMS,
            feet: kind === "plank" ? TOES : SOLES,
            approach: 2,
            hold: 2,
          }),
        }),
        promises: [
          { type: "order", instants: ["supported", "held"] },
          { type: "last", from: "supported", to: "held", minimum: 2 },
          ...(
            ["leftHand", "rightHand", "leftFoot", "rightFoot"] as const
          ).map(
            (part): IMotionFeaturePromise => ({
              type: "contact",
              part,
              open: true,
              during: { type: "between", from: "supported", to: "held" },
            }),
          ),
          { type: "end", base: "leaning" },
        ],
      }),
    ),
  ];
}

/** A level floor station, `x` across and `z` ahead of the performer, metres. */
function station(x: number, z: number): IAutoMovieMotionFrameTarget {
  return {
    type: "world",
    transform: {
      position: { x, y: 0, z },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
  };
}

/** The palm stations, shoulder-wide ahead of the body. */
const PALMS = {
  left: station(0.2, 0.45),
  right: station(-0.2, 0.45),
};

/** The rear stations of the feet. */
const TOES = {
  left: station(0.1, -0.75),
  right: station(-0.1, -0.75),
};

/** The soles of the downward dog, hip-wide and nearer the palms than toes. */
const SOLES = {
  left: station(0.15, -0.5),
  right: station(-0.15, -0.5),
};

const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};
