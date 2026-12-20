import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A flinch peaks and a stagger is caught within the film. A knockdown lands on
 * its seat with its feet, and lies on the floor once it ends.
 */
export function reactionFeatures(): readonly IMotionFeatureCase[] {
  return [
    ...THREATS.map(([label, at]) => flinch(label, at)),
    ...THREATS.map(([label, at]) => stagger(label, at)),
    knockdown(),
    ...THREATS.map(([label, at]) =>
      single(
        `reaction-startle-${label}`,
        {
          name: "startle",
          template: AutoMovieMotionHumanReaction.startle,
          params: { target: from(at) },
        },
        [{ type: "order", instants: [START, "stroke", "relax"] }],
      ),
    ),
    ...THREATS.map(([label, at]) =>
      single(
        `reaction-grabbed-${label}`,
        {
          name: "grabbed",
          template: AutoMovieMotionHumanReaction.grabbed,
          params: { target: from(at) },
        },
        [{ type: "order", instants: ["strokeStart", "stroke", "relax"] }],
      ),
    ),
    ...THREATS.map(([label, at]) =>
      single(
        `reaction-shoved-${label}`,
        {
          name: "shoved",
          template: AutoMovieMotionHumanReaction.shoved,
          params: { target: from(at) },
        },
        [{ type: "order", instants: ["tipped", "caught"] }],
      ),
    ),
    single(
      "reaction-duck",
      {
        name: "duck",
        template: AutoMovieMotionHumanReaction.duck,
        params: {},
      },
      [
        { type: "order", instants: ["descend", "lowest", "ascend"] },
        {
          // The hips sink under the threat's line.
          type: "travel",
          point: { type: "joint", bone: "hips" },
          from: START,
          to: "lowest",
          measure: "height",
          maximum: -AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
        },
        { type: "end", base: "standing" },
      ],
    ),
    single(
      "reaction-dive-for-cover",
      {
        name: "dive",
        template: AutoMovieMotionHumanReaction.diveForCover,
        params: {},
      },
      [{ type: "end", base: "lying" }],
    ),
    ...(["left", "right"] as const).map((side) =>
      single(
        `reaction-slip-on-ice-${side}`,
        {
          name: "slip",
          template: AutoMovieMotionHumanReaction.slipOnIce,
          params: { side, travel: SLIP, slip: 0.3, recover: 1, lean: 15 },
        },
        [
          { type: "order", instants: ["slipped", "caught", "recovered"] },
          {
            // The slipping heel slides ahead by the distance asked.
            type: "travel",
            point: { type: "joint", bone: `${side}Foot` },
            from: START,
            to: "caught",
            measure: "floor",
            minimum: SLIP - AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
            maximum: SLIP + AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
          },
          { type: "end", base: "standing" },
        ],
      ),
    ),
    single(
      "reaction-balance-recovery",
      {
        name: "recovery",
        template: AutoMovieMotionHumanReaction.balanceRecovery,
        params: { impulse: { x: 0, y: 0, z: -30 }, wait: 0.3, recover: 1.5 },
      },
      [
        { type: "order", instants: [START, "disturbed", END] },
        { type: "end", base: "standing" },
      ],
    ),
  ];
}

/** One reaction played by one standing performer. */
function single<P extends object>(
  name: string,
  play: IAutoMovieMotionHumanPlaying<P>,
  promises: IMotionFeatureCase["promises"],
): IMotionFeatureCase {
  return {
    name,
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play(play).node,
    promises,
  };
}

/** The distance the slipping heel is asked to slide, metres. */
const SLIP: number = 0.3;

/** A flinch from a threat. */
function flinch(label: string, at: IAutoMovieVector3): IMotionFeatureCase {
  return {
    name: `reaction-flinch-${label}`,
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "flinch",
      template: AutoMovieMotionHumanReaction.flinch,
      params: { target: from(at) },
    }).node,
    promises: [{ type: "order", instants: [START, "stroke", END] }],
  };
}

/** A stagger from a push away from a threat. */
function stagger(label: string, at: IAutoMovieVector3): IMotionFeatureCase {
  return {
    name: `reaction-stagger-${label}`,
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "stagger",
      template: AutoMovieMotionHumanReaction.stagger,
      params: { target: from(at), speed: PUSH },
    }).node,
    promises: [{ type: "order", instants: [START, "caught", END] }],
  };
}

/** A knockdown from a blow ahead. */
function knockdown(): IMotionFeatureCase {
  const rests = {
    minimum: -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  } as const;
  return {
    name: "reaction-knockdown",
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "knockdown",
      template: AutoMovieMotionHumanReaction.knockdown,
      params: {},
    }).node,
    promises: [
      { type: "order", instants: [START, "seated", END] },
      {
        type: "height",
        bones: ["hips", "leftUpperLeg", "rightUpperLeg"],
        during: { type: "at", instants: ["seated"] },
        ...rests,
      },
      {
        type: "height",
        bones: [
          "leftLowerLeg",
          "rightLowerLeg",
          "leftFoot",
          "rightFoot",
          "leftToes",
          "rightToes",
        ],
        during: { type: "at", instants: ["seated"] },
        ...rests,
      },
      {
        type: "height",
        bones: ["hips", "chest", "head"],
        during: { type: "at", instants: [END] },
        ...rests,
      },
    ],
  };
}

/** A threat as the target of a reaction. */
function from(at: IAutoMovieVector3): IAutoMovieMotionTarget {
  return { kind: "point", at, frame: "world" };
}

/** Where each threat stands at head height, ahead and to the left. */
const THREATS: readonly [string, IAutoMovieVector3][] = [
  ["ahead", { x: 0, y: 1.6, z: 1 }],
  ["side", { x: 1, y: 1.6, z: 0 }],
];

/** The centre of mass's speed away from the threat in a push, m/s. */
const PUSH: number = 1;

const START: IMotionFeatureCase.Instant = { type: "film", bound: "start" };
const END: IMotionFeatureCase.Instant = { type: "film", bound: "end" };
