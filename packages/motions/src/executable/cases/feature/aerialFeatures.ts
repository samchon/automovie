import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanAerial } from "../../../templates/locomotion/airborne/AutoMovieMotionHumanAerial";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A two-foot jump leaves the floor and comes down on the spot it was given, a
 * landing absorbs the arrival and ends standing, and a canopy descent reaches
 * the ground after the canopy opens.
 */
export function aerialFeatures(): readonly IMotionFeatureCase[] {
  const land = (
    chain: AutoMovieMotionHumanChain,
    feet?: "both" | "left" | "right",
  ): AutoMovieMotionHumanChain =>
    chain.play({
      name: "land",
      template: AutoMovieMotionHumanAerial.land,
      params: feet === undefined ? { recover: 0.6 } : { recover: 0.6, feet },
    });
  return [
    {
      name: "aerial-jump-up",
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          name: "jump",
          template: AutoMovieMotionHumanAerial.jump,
          params: { apex: 0.3, push: 0.5 },
        }),
      ).node,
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
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          name: "jump",
          template: AutoMovieMotionHumanAerial.jump,
          params: {
            apex: 0.3,
            push: 0.5,
            to: {
              type: "world",
              transform: { position: SPOT, rotation: UPRIGHT },
            },
          },
        }),
      ).node,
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
      performers: [PERFORMER],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          name: "jump",
          template: AutoMovieMotionHumanAerial.jump,
          params: { apex: 0.3, push: 0.5, depth: 110, arms: false },
        }),
      ).node,
      promises: [
        { type: "order", instants: ["takeoff", "touchdown"] },
        { type: "end", base: "standing" },
      ],
    },
    ...(["left", "right"] as const).map(
      (foot): IMotionFeatureCase => ({
        name: `aerial-land-${foot}-foot`,
        performers: [PERFORMER],
        composition: land(
          AutoMovieMotionHumanChain.subject("a").play({
            name: "jump",
            template: AutoMovieMotionHumanAerial.jump,
            params: { apex: 0.3, push: 0.5 },
          }),
          foot,
        ).node,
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
      performers: [{ ...PERFORMER, at: { x: 0, y: JUMP_HEIGHT, z: 0 } }],
      composition: land(
        AutoMovieMotionHumanChain.subject("a").play({
          name: "canopyDescent",
          template: AutoMovieMotionHumanAerial.canopyDescent,
          params: { canopy: { height: 100, drag: 25, inflation: 2 } },
        }),
      ).node,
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
