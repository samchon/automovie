import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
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
  ];
}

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
    minimum: -AutoMovieCoreFilmTolerance.RIGID,
    maximum: AutoMovieCoreFilmTolerance.SITE,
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
