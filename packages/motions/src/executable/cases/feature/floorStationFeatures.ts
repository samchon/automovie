import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { AutoMovieHumanSide, IAutoMovieMotionFrameTargetWorld, IAutoMovieVector3 } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMat } from "../../../templates/activity/exercise/AutoMovieMotionHumanMat";
import { AutoMovieMotionHumanWorkout } from "../../../templates/activity/exercise/AutoMovieMotionHumanWorkout";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * Floor work on staged stations: a burpee comes down onto its palms and toes and
 * jumps back up to stand, and a held floor pose bears on both palms and both
 * feet to its end.
 */
export function floorStationFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...(["m-average", "f-small"] as const).map((body): IMotionFeatureCase => ({
      name: `floor-burpee-${body}`,
      location: here(),
      performers: [{ subject: "a", body }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "burpee",
        location: here(),
        ...AutoMovieMotionHumanMat.burpee({
          count: 1,
          footLift: 0.1,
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
        { type: "order", instants: ["palms1", "plank1", "chest1", "press1", "tuck1", "drive1", "takeoff1", "landed1"] },
        {
          type: "height",
          bones: ["leftFoot", "rightFoot"],
          during: { type: "at", instants: ["takeoff1"] },
        },
        ...SIDES.map((side): IMotionFeaturePromise => ({
          type: "past", point: { type: "region", region: sided("palm", side) }, of: FLOOR, along: UP,
          during: { type: "between", from: "palms1", to: "drive1" }, minimum: -0.02, maximum: 0.03,
        })),
        // One line in the plank, then the breastbone on the floor.
        { type: "past", as: "share", point: NECK, of: HIPS, along: AHEAD, during: at("plank1"), minimum: 0.85 },
        { type: "past", as: "share", point: HIPS, of: { type: "joint", bone: "leftFoot" }, along: AHEAD, during: at("plank1"), minimum: 0.85 },
        { type: "past", point: { type: "region", region: "sternum" }, of: FLOOR, along: UP, during: at("chest1"), maximum: 0.05 },
        // Both soles are in the air in the middle of the jump.
        ...SIDES.map((side): IMotionFeaturePromise => ({
          type: "past", point: { type: "region", region: sided("sole", side) }, of: FLOOR, along: UP, minimum: 0.05,
          during: { type: "at", instants: [{ type: "share", from: "takeoff1", to: "landed1", share: 0.5 }] },
        })),
        { type: "end", base: "standing" },
      ],
    })),
    ...(["plank", "downwardDog"] as const).map(
      (kind): IMotionFeatureCase => ({
        name: `floor-hold-${kind}`,
        location: here(),
        performers: [PERFORMER],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "hold",
          location: here(),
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
          ...SIDES.flatMap((side): IMotionFeaturePromise[] => {
            const held: IMotionFeatureCase.Span = { type: "between", from: "supported", to: "held" };
            return [
              { type: "past", point: { type: "region", region: sided("palm", side) }, of: FLOOR, along: UP, during: held, minimum: -0.02, maximum: 0.03 },
              { type: "apart", a: { type: "region", region: sided("palm", side) }, b: mark(PALMS[side]), during: held, maximum: 0.1 },
              { type: "bend", bone: `${side}LowerArm`, axis: "flexion", during: held, minimum: -5, maximum: 15 },
              { type: "bend", bone: `${side}LowerLeg`, axis: "flexion", during: held, minimum: -5, maximum: 15 },
              // A plank stands on its toes, a dog comes down on its soles.
              {
                type: "past", point: { type: "region", region: sided("heel", side) }, of: FLOOR, along: UP, during: held,
                ...(kind === "plank" ? { minimum: 0.05 } : { minimum: -0.02, maximum: 0.03 }),
              },
            ];
          }),
          // A plank is one line from the shoulders to the heels; the hips are the top of a dog.
          ...(kind === "plank"
            ? [
              { type: "past", as: "share", point: NECK, of: HIPS, along: AHEAD, during: at("supported", "held"), minimum: 0.85 },
              { type: "past", as: "share", point: HIPS, of: { type: "joint", bone: "leftFoot" }, along: AHEAD, during: at("supported", "held"), minimum: 0.85 },
              { type: "past", point: { type: "region", region: "seat" }, of: FLOOR, along: UP, during: at("supported", "held"), minimum: 0.2, maximum: 0.65 },
            ] as const
            : [
              { type: "past", point: HIPS, of: NECK, along: UP, during: at("supported", "held"), minimum: 0.2 },
              { type: "past", point: HIPS, of: { type: "joint", bone: "leftFoot" }, along: UP, during: at("supported", "held"), minimum: 0.6 },
            ] as const),
          { type: "end", base: "leaning" },
        ],
      }),
    ),
  ];
}

function at(...instants: readonly string[]): IMotionFeatureCase.IAt {
  return { type: "at", instants };
}

/** A station as a point of the world. */
function mark({ transform }: IAutoMovieMotionFrameTargetWorld): IMotionFeaturePoint {
  return { type: "world", point: transform.position };
}

const SIDES: readonly AutoMovieHumanSide[] = ["left", "right"];
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const AHEAD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const FLOOR: IMotionFeaturePoint = { type: "world", point: { x: 0, y: 0, z: 0 } };
const NECK: IMotionFeaturePoint = { type: "joint", bone: "neck" };
const HIPS: IMotionFeaturePoint = { type: "joint", bone: "hips" };

/** A level floor station, `x` across and `z` ahead of the performer, metres. */
function station(x: number, z: number): IAutoMovieMotionFrameTargetWorld {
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
