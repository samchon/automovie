import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion, AutoMovieGeometryTransform } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanDarts } from "../../../templates/activity/sport/AutoMovieMotionHumanDarts";
import { AutoMovieMotionHumanEveryday } from "../../../templates/everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanHandling } from "../../../templates/interaction/handling/AutoMovieMotionHumanHandling";
import { toolCaseContact } from "../internal/toolCaseContact";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A dart stays in the throwing hand up to the release, then leaves it and
 * travels toward the board.
 */
export function dartFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "darts-throw-right",
      location: { file: "packages/motions/src/executable/cases/feature/dartFeatures.ts", line: 24, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      props: [dart(), board()],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          id: "stand",
          location: { file: "packages/motions/src/executable/cases/feature/dartFeatures.ts", line: 30, column: 11 },
          ...AutoMovieMotionHumanEveryday.stand({ hold: 0.3 }),
        })
        .play({
          id: "take",
          location: { file: "packages/motions/src/executable/cases/feature/dartFeatures.ts", line: 35, column: 11 },
          ...AutoMovieMotionHumanHandling.pickUp({ prop: "dart", handle: "grip", hand: "right", lift: 0 }),
        })
        .play({
          id: "throw",
          location: { file: "packages/motions/src/executable/cases/feature/dartFeatures.ts", line: 40, column: 11 },
          ...AutoMovieMotionHumanDarts.throwDart({
            dart: "dart",
            side: "right",
            board: { type: "site", entity: "board", site: "bull" },
            flight: 0.4,
            prepare: 0.6,
            deliver: 0.15,
            follow: 0.2,
            recover: 0.6,
            ready: { rightUpperArm: [60, 0, 0], rightLowerArm: [100, 0, 0] },
            released: { rightUpperArm: [60, 0, 0], rightLowerArm: [30, 0, 0] },
            followed: { rightUpperArm: [50, 0, 0], rightLowerArm: [10, 0, 0] },
          }),
        }),
      promises: [
        { type: "order", instants: [at("ready"), at("release"), at("relax")] },
        {
          type: "contact",
          part: "rightHand",
          kind: "grip",
          with: "dart",
          open: true,
          during: { type: "at", instants: [at("ready")] },
        },
        {
          type: "contact",
          part: "rightHand",
          with: "dart",
          open: false,
          during: { type: "at", instants: [at("relax")] },
        },
        {
          type: "travel",
          point: { type: "site", prop: "dart", site: "tip" },
          from: at("release"),
          to: at("relax"),
          measure: "floor",
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
      ],
    },
  ];
}

/** An event of the throw. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "throw" };
}

/**
 * A 0.15 m dart at the right hand's reach, its point along +Z, taken by its
 * barrel from above.
 */
function dart(): IAutoMovieMotionHumanProp {
  return {
    subject: "dart",
    frame: {
      position: { x: -0.22, y: 0.95, z: 0.15 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
    points: {},
    shapes: [
      {
        id: "barrel",
        material: "brass",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({
            x: 1,
            y: 0,
            z: 0,
          })(90),
        },
        kind: "capsule",
        radius: 0.004,
        halfLength: 0.07,
      },
    ],
    affordances: [
      toolCaseContact(
        "grip",
        "handle",
        { x: 0, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
        { grip: "precision", aperture: 0.008, length: 0.05 },
      ),
      toolCaseContact(
        "tip",
        "surface",
        { x: 0, y: 0, z: 0.075 },
        { x: 0, y: 0, z: 1 },
        { x: 1, y: 0, z: 0 },
      ),
    ],
  };
}

/**
 * A board on the wall with its bull 1.73 m up and 2.37 m ahead, the throwing
 * distance and height of the sport's rules.
 */
function board(): IAutoMovieMotionPerformance.IProp {
  const location: IAutoMovieCompilerLocation = { file: "packages/motions/src/executable/cases/feature/dartFeatures.ts", line: 144, column: 3 };
  const contact: IAutoMovieAffordance = toolCaseContact(
    "bull",
    "surface",
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 1, y: 0, z: 0 },
  );
  return {
    id: "board", location,
    frame: {
      position: { x: 0, y: 1.73, z: 2.37 },
      rotation: AutoMovieGeometryQuaternion.identity(),
    },
    points: {},
    subject: {
      type: "supplied-model", id: "board", location,
      source: {
        type: "rig",
        entity: {
          profile: null,
          rig: {
            id: "board",
            bones: [{
              bone: "board", parent: null, joint: { type: "fixed" },
              rest: AutoMovieGeometryTransform.identity(),
            }],
          },
          bodies: [], slots: [], effectors: [],
          sites: [{ id: contact.id, link: "board", affordance: contact }],
        },
      },
    },
  };
}
