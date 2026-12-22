import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanAerial } from "../../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A two-foot jump leaves the floor and comes down on the spot it was given, a
 * landing absorbs the arrival and ends standing, and a canopy descent reaches
 * the ground after the canopy opens.
 */
export function aerialFeatures(): readonly IMotionFeatureCase[] {
  const land = (
    chain: AutoMovieMotionHumanChainCore,
    feet?: "both" | "left" | "right",
  ): AutoMovieMotionHumanChainCore =>
    chain.play({
      id: "land",
      location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 21, column: 7 },
      ...AutoMovieMotionHumanAerial.land(feet === undefined ? { recover: 0.6 } : { recover: 0.6, feet }),
    });
  return [
    {
      name: "aerial-jump-up",
      location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 27, column: 7 },
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "jump",
          location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 32, column: 11 },
          ...AutoMovieMotionHumanAerial.jump({ apex: 0.3, push: 0.5 }),
        }),
      ),
      promises: [
        { type: "order", instants: ["takeoff", "touchdown"] },
        {
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: { type: "film", bound: "start" },
          to: "takeoff",
          measure: "floor",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "aerial-jump-to-spot",
      location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 51, column: 7 },
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "jump",
          location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 56, column: 11 },
          ...AutoMovieMotionHumanAerial.jump({
            apex: 0.3,
            push: 0.5,
            to: {
              type: "world",
              transform: { position: SPOT, rotation: UPRIGHT },
            },
          }),
        }),
      ),
      promises: [
        { type: "order", instants: ["takeoff", "touchdown"] },
        {
          type: "meet",
          a: { type: "root" },
          b: { type: "world", point: SPOT },
          during: { type: "at", instants: ["touchdown"] },
          on: "floor",
        },
        { type: "end", base: "standing" },
      ],
    },
    {
      name: "aerial-jump-deep-crouch",
      location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 81, column: 7 },
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "jump",
          location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 86, column: 11 },
          ...AutoMovieMotionHumanAerial.jump({ apex: 0.3, push: 0.5, depth: 110, arms: false }),
        }),
      ),
      promises: [
        { type: "order", instants: ["takeoff", "touchdown"] },
        { type: "end", base: "standing" },
      ],
    },
    ...(["left", "right"] as const).map(
      (foot): IMotionFeatureCase => ({
        name: `aerial-land-${foot}-foot`,
        location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 98, column: 9 },
        performers: [PERFORMER],
        composition: land(
          AutoMovieMotionHumanChain.subject("a").play({
            id: "jump",
            location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 103, column: 13 },
            ...AutoMovieMotionHumanAerial.jump({ apex: 0.3, push: 0.5 }),
          }),
          foot,
        ),
        promises: [
          { type: "order", instants: ["takeoff", "touchdown"] },
          // The bearing foot arrives on its ball, as the push left it, and
          // lies flat once the heel comes down.
          {
            type: "contact",
            part: foot === "left" ? "leftFoot" : "rightFoot",
            kind: "pivot",
            open: true,
            during: { type: "at", instants: ["touchdown"] },
          },
          {
            type: "contact",
            part: foot === "left" ? "leftFoot" : "rightFoot",
            kind: "plant",
            open: true,
            during: { type: "at", instants: [{ type: "film", bound: "end" }] },
          },
          { type: "end", base: "standing" },
        ],
      }),
    ),
    {
      name: "aerial-canopy-descent",
      location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 132, column: 7 },
      performers: [{ ...PERFORMER, at: { x: 0, y: JUMP_HEIGHT, z: 0 } }],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          id: "canopyDescent",
          location: { file: "packages/motions/src/executable/cases/feature/aerialFeatures.ts", line: 137, column: 11 },
          ...AutoMovieMotionHumanAerial.canopyDescent({ drag: 0.7, canopy: { height: 300, drag: 88, inflation: 2 } }),
        }),
      ),
      promises: [
        {
          type: "order",
          instants: [
            { type: "film", bound: "start" },
            "deploy",
            "full",
            "touchdown",
          ],
        },
        { type: "end", base: "standing" },
      ],
    },
  ];
}

/** The one person. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

/** A floor spot 0.6 m ahead and the heading kept there. */
const SPOT: IAutoMovieVector3 = { x: 0, y: 0, z: 0.6 };
const UPRIGHT = { x: 0, y: 0, z: 0, w: 1 };

/** Metres above the ground where the canopy descent starts. */
const JUMP_HEIGHT: number = 1000;
