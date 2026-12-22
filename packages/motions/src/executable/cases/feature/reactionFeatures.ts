import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanReaction } from "../../../templates/expression/reaction/AutoMovieMotionHumanReaction";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface IStaging {
  flinch?: Omit<AutoMovieMotionHumanReaction.IFlinch, "target">;
  startle?: Omit<AutoMovieMotionHumanReaction.IStartle, "target">;
  grabbed?: Omit<AutoMovieMotionHumanReaction.ITrunk, "target">;
  shoveSpeed?: number;
  duck?: Parameters<typeof AutoMovieMotionHumanReaction.duck>[0];
  dive?: Parameters<typeof AutoMovieMotionHumanReaction.diveForCover>[0];
  knockdown?: AutoMovieMotionHumanReaction.IKnockdown;
}

export function reactionFeatures(stage: IStaging = {}): readonly IMotionFeatureCase[] {
  return [
    ...THREATS.map(([label, at]) => flinch(label, at, stage.flinch ?? DEFAULT_FLINCH)),
    ...THREATS.map(([label, at]) => stagger(label, at)),
    knockdown(stage.knockdown ?? DEFAULT_KNOCKDOWN),
    ...THREATS.map(([label, at]) =>
      single(
        `reaction-startle-${label}`,
        () => ({
          id: "startle",
          location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 41, column: 11 },
          ...AutoMovieMotionHumanReaction.startle({ ...(stage.startle ?? DEFAULT_STARTLE), target: from(at) }),
        }),
        [{ type: "order", instants: [START, "stroke", "relax"] }],
      ),
    ),
    ...THREATS.map(([label, at]) =>
      single(
        `reaction-grabbed-${label}`,
        () => ({
          id: "grabbed",
          location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 52, column: 11 },
          ...AutoMovieMotionHumanReaction.grabbed({ ...(stage.grabbed ?? DEFAULT_GRABBED), target: from(at) }),
        }),
        [{ type: "order", instants: ["strokeStart", "stroke", "relax"] }],
      ),
    ),
    ...THREATS.map(([label, at]) =>
      single(
        `reaction-shoved-${label}`,
        () => ({
          id: "shoved",
          location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 63, column: 11 },
          ...AutoMovieMotionHumanReaction.shoved({ speed: stage.shoveSpeed ?? DEFAULT_SHOVE_SPEED, target: from(at) }),
        }),
        [{ type: "order", instants: ["tipped", "caught"] }],
      ),
    ),
    single(
      "reaction-duck",
      () => ({
        id: "duck",
        location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 73, column: 9 },
        ...AutoMovieMotionHumanReaction.duck(stage.duck ?? DEFAULT_DUCK),
      }),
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
      () => ({
        id: "dive",
        location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 94, column: 9 },
        ...AutoMovieMotionHumanReaction.diveForCover(stage.dive ?? DEFAULT_DIVE),
      }),
      [{ type: "end", base: "lying" }],
    ),
    ...(["left", "right"] as const).map((side) =>
      single(
        `reaction-slip-on-ice-${side}`,
        () => ({
          id: "slip",
          location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 104, column: 11 },
          ...AutoMovieMotionHumanReaction.slipOnIce({ side, travel: SLIP, slip: 0.3, recover: 1, lean: 15 }),
        }),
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
      () => ({
        id: "recovery",
        location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 127, column: 9 },
        ...AutoMovieMotionHumanReaction.balanceRecovery({ impulse: { x: 0, y: 0, z: -30 }, wait: 0.3, recover: 1.5 }),
      }),
      [
        { type: "order", instants: [START, "disturbed", END] },
        { type: "end", base: "standing" },
      ],
    ),
  ];
}

/** One reaction played by one standing performer. */
function single(
  name: string,
  play: () => AutoMovieMotionHumanChainCore.IProps,
  promises: IMotionFeatureCase["promises"],
): IMotionFeatureCase {
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 146, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() { return AutoMovieMotionHumanChain.subject("a").play(play()); },
    promises,
  };
}

/** The distance the slipping heel is asked to slide, metres. */
const SLIP: number = 0.3;

/** A flinch from a threat. */
function flinch(label: string, at: IAutoMovieVector3, pose: NonNullable<IStaging["flinch"]>): IMotionFeatureCase {
  return {
    name: `reaction-flinch-${label}`,
    location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 160, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "flinch",
        location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 165, column: 9 },
        ...AutoMovieMotionHumanReaction.flinch({ ...pose, target: from(at) }),
      });
    },
    promises: [{ type: "order", instants: [START, "stroke", END] }],
  };
}

/** A stagger from a push away from a threat. */
function stagger(label: string, at: IAutoMovieVector3): IMotionFeatureCase {
  return {
    name: `reaction-stagger-${label}`,
    location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 177, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "stagger",
      location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 181, column: 7 },
      ...AutoMovieMotionHumanReaction.stagger({ target: from(at), speed: PUSH }),
    }),
    promises: [{ type: "order", instants: [START, "caught", END] }],
  };
}

/** A knockdown from a blow ahead. */
function knockdown(timing: NonNullable<IStaging["knockdown"]>): IMotionFeatureCase {
  const rests = {
    minimum: -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
    maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
  } as const;
  return {
    name: "reaction-knockdown",
    location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 196, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "knockdown",
        location: { file: "packages/motions/src/executable/cases/feature/reactionFeatures.ts", line: 201, column: 9 },
        ...AutoMovieMotionHumanReaction.knockdown(timing),
      });
    },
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

const DEFAULT_STARTLE: NonNullable<IStaging["startle"]> = {
  rise: 0.2,
  recover: 0.4,
  lean: 12,
  duck: 8,
  shift: 0.06,
  left: {
    effector: { type: "hand", side: "left", surface: "fist" },
    target: { type: "site", site: "cheekLeft" },
  },
  right: {
    effector: { type: "hand", side: "right", surface: "fist" },
    target: { type: "site", site: "cheekRight" },
  },
};

const DEFAULT_FLINCH: NonNullable<IStaging["flinch"]> = {
  ...DEFAULT_STARTLE,
  intensity: 1,
};

const DEFAULT_GRABBED: NonNullable<IStaging["grabbed"]> = {
  lean: 14,
  shift: 0.06,
  rise: 0.25,
  hold: 0.2,
  recover: 0.35,
};

const DEFAULT_SHOVE_SPEED: number = 1.0;

const DEFAULT_DUCK: NonNullable<IStaging["duck"]> = {
  depth: 0.35,
  pitch: 18,
  descend: 0.3,
  hold: 0.4,
  ascend: 0.35,
};

const DEFAULT_DIVE: NonNullable<IStaging["dive"]> = {
  from: "standing",
  kneel: 0.4,
  stage: 0.4,
  hold: 0.6,
};

const DEFAULT_KNOCKDOWN: NonNullable<IStaging["knockdown"]> = {
  seated: 0.45,
  roll: 0.4,
  hold: 0.6,
};
