import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanFace } from "../../../templates/everyday/tasks/AutoMovieMotionHumanFace";
import { AutoMovieMotionHumanRest } from "../../../templates/everyday/tasks/AutoMovieMotionHumanRest";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IFaceStage {
  rubEyes?: Omit<Parameters<typeof AutoMovieMotionHumanFace.rubEyes>[0], "subject" | "hand" | "prop" | "point">;
  applyCream?: Omit<Parameters<typeof AutoMovieMotionHumanFace.applyCream>[0], "subject" | "hand" | "prop" | "point">;
  blowNose?: Omit<Parameters<typeof AutoMovieMotionHumanFace.blowNose>[0], "subject" | "head" | "hand" | "prop" | "point">;
  applyLipstick?: Omit<Parameters<typeof AutoMovieMotionHumanFace.applyLipstick>[0], "subject" | "hand" | "prop" | "point">;
  lightCigarette?: Omit<Parameters<typeof AutoMovieMotionHumanFace.lightCigarette>[0], "hand" | "prop" | "point">;
  checkWatch?: Omit<Parameters<typeof AutoMovieMotionHumanFace.checkWatch>[0], "hand" | "prop" | "point">;
  checkPhone?: Omit<Parameters<typeof AutoMovieMotionHumanFace.checkPhone>[0], "hand" | "prop" | "point">;
  selfie?: Omit<Parameters<typeof AutoMovieMotionHumanFace.selfie>[0], "hand" | "prop" | "point">;
  fanSelf?: Omit<Parameters<typeof AutoMovieMotionHumanFace.fanSelf>[0], "prop" | "point">;
}

/**
 * A hand brought to the face reaches the place its habit names, a lighter stops
 * short of the lips, a watch or a phone is raised, and resting hands stay where
 * they were put.
 */
export function faceRestFeatures(stage: IFaceStage = {}): readonly IMotionFeatureCase[] {
  return [
    habit(
      "face-rub-eyes",
      () => AutoMovieMotionHumanFace.rubEyes({
        ...(stage.rubEyes ?? DEFAULT_RUB_EYES), subject: "a", hand: "right",
      }),
      "atEyes",
      [
        meets("indexTipRight", "noseBridge", "atEyes"),
      ],
    ),
    habit(
      "face-apply-cream",
      () => AutoMovieMotionHumanFace.applyCream({
        ...(stage.applyCream ?? DEFAULT_APPLY_CREAM), subject: "a",
      }),
      "atFace",
      [
        meets("palmRight", "cheekRight", "atFace"),
        meets("palmLeft", "cheekLeft", "atFace"),
      ],
    ),
    habit(
      "face-blow-nose",
      () => AutoMovieMotionHumanFace.blowNose({
        ...(stage.blowNose ?? DEFAULT_BLOW_NOSE), subject: "a", hand: "right", head: 20,
      }),
      "atNose",
      [meets("palmRight", "nose", "atNose")],
    ),
    habit(
      "face-apply-lipstick",
      () => AutoMovieMotionHumanFace.applyLipstick({
        ...(stage.applyLipstick ?? DEFAULT_APPLY_LIPSTICK), subject: "a", hand: "right",
      }),
      "atMouth",
      [meets("indexTipRight", "mouth", "atMouth")],
    ),
    habit(
      "face-light-cigarette",
      () => AutoMovieMotionHumanFace.lightCigarette({
        ...(stage.lightCigarette ?? DEFAULT_LIGHT_CIGARETTE), hand: "right",
      }),
      "atFlame",
      [
        {
          type: "apart",
          a: { type: "region", region: "palmRight" },
          b: { type: "region", region: "mouth" },
          during: { type: "at", instants: ["atFlame"] },
          minimum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        },
      ],
    ),
    habit(
      "face-check-watch",
      () => AutoMovieMotionHumanFace.checkWatch({
        ...(stage.checkWatch ?? DEFAULT_CHECK_WATCH),
      }),
      "atWatch",
      [
        raised("leftHand", "atWatch"),
      ],
    ),
    habit(
      "face-check-phone",
      () => AutoMovieMotionHumanFace.checkPhone({
        ...(stage.checkPhone ?? DEFAULT_CHECK_PHONE), hand: "right",
      }),
      "atSheet",
      [
        raised("rightHand", "atSheet"),
      ],
    ),
    habit(
      "face-selfie",
      () => AutoMovieMotionHumanFace.selfie({
        ...(stage.selfie ?? DEFAULT_SELFIE), hand: "right",
      }),
      "atCamera",
      [
        raised("rightHand", "atCamera"),
      ],
    ),
    habit(
      "face-fan-self",
      () => AutoMovieMotionHumanFace.fanSelf({
        ...(stage.fanSelf ?? DEFAULT_FAN_SELF),
      }),
      undefined,
      [],
    ),
    ...(["side", "pocket", "hip", "chinRest"] as const).map(
      (place): IMotionFeatureCase =>
        rest(`rest-${place}`, { left: place, right: place }),
    ),
    rest("rest-crossed", { left: "crossed", right: "crossed" }),
    rest("rest-claspedFront", { left: "claspedFront", right: "claspedFront" }),
    rest("rest-claspedBehind", { left: "claspedBehind", right: "claspedBehind" }),
    rest("rest-behindHead", { left: "behindHead", right: "behindHead" }),
  ];
}

/** One face habit from quiet standing, its arm coming back to where it was. */
function habit(
  name: string,
  play: () => Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">,
  arrival: string | undefined,
  promises: IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/faceRestFeatures.ts", line: 143, column: 5 },
    performers: [PERFORMER],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "habit",
        location: { file: "packages/motions/src/executable/cases/feature/faceRestFeatures.ts", line: 148, column: 9 },
        ...play(),
      });
    },
    promises: [
      ...(arrival === undefined
        ? []
        : [
            {
              type: "order" as const,
              instants: [
                { type: "film" as const, bound: "start" as const },
                arrival,
                { type: "film" as const, bound: "end" as const },
              ],
            },
          ]),
      ...promises,
      ...(["leftHand", "rightHand"] as const).map(
        (bone): IMotionFeaturePromise => ({
          type: "travel",
          point: { type: "joint", bone },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        }),
      ),
    ],
  };
}

/** Hands brought to their places stay there to the end. */
function rest(
  name: string,
  params: IAutoMovieMotionHumanRest.IParams,
): IMotionFeatureCase {
  const claspedBehind = params.left === "claspedBehind";
  const crossed = params.left === "crossed";
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/faceRestFeatures.ts", line: 187, column: 5 },
    performers: [PERFORMER],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "rest",
      location: { file: "packages/motions/src/executable/cases/feature/faceRestFeatures.ts", line: 191, column: 7 },
      ...AutoMovieMotionHumanRest.rest({
        ...params,
        hold: 1,
        approach: 0.45,
        ...(claspedBehind ? { lower: 0.3 } : {}),
        ...(crossed ? { close: 0.2 } : {}),
      }),
    }),
    promises: [
      ...(["leftHand", "rightHand"] as const).map(
        (bone): IMotionFeaturePromise => ({
          type: "travel",
          point: { type: "joint", bone },
          from: "placed",
          to: { type: "film", bound: "end" },
          measure: "distance",
          maximum: AutoMovieGeometryFilmToleranceOperations.FILM_SITE,
        }),
      ),
      { type: "end", base: "standing" },
    ],
  };
}

/** A region of a hand meets a region of the face. */
function meets(
  hand: AutoMovieHumanoidRegion,
  face: AutoMovieHumanoidRegion,
  instant: string,
): IMotionFeaturePromise {
  return {
    type: "meet",
    a: { type: "region", region: hand },
    b: { type: "region", region: face },
    during: { type: "at", instants: [instant] },
  };
}

/** A hand is higher at an instant than it started. */
function raised(
  bone: "leftHand" | "rightHand",
  instant: string,
): IMotionFeaturePromise {
  return {
    type: "travel",
    point: { type: "joint", bone },
    from: { type: "film", bound: "start" },
    to: instant,
    measure: "height",
    minimum: AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT,
  };
}

/** The one person. */
const PERFORMER: IMotionFeatureCase.IPerformer = {
  subject: "a",
  body: "m-average",
};

const VISIT = { approach: 0.45, hold: 0.4, recover: 0.45 } as const;

const DEFAULT_RUB_EYES: NonNullable<IFaceStage["rubEyes"]> = {
  ...VISIT,
  strokeSeconds: 0.5,
  to: {
    type: "proportional",
    of: { type: "site", site: "noseBridge" },
    axes: "heading",
    x: { metres: -0.025 },
  },
};

const DEFAULT_APPLY_CREAM: NonNullable<IFaceStage["applyCream"]> = {
  ...VISIT,
  strokeSeconds: 0.6,
  left: {
    type: "proportional",
    of: { type: "site", site: "cheekLeft" },
    axes: "heading",
    y: { metres: 0.03 },
  },
  right: {
    type: "proportional",
    of: { type: "site", site: "cheekRight" },
    axes: "heading",
    y: { metres: 0.03 },
  },
};

const DEFAULT_BLOW_NOSE: NonNullable<IFaceStage["blowNose"]> = {
  ...VISIT,
};

const DEFAULT_APPLY_LIPSTICK: NonNullable<IFaceStage["applyLipstick"]> = {
  ...VISIT,
  strokeSeconds: 0.45,
  to: {
    type: "proportional",
    of: { type: "site", site: "mouth" },
    axes: "heading",
    x: { metres: 0.03 },
  },
};

const DEFAULT_LIGHT_CIGARETTE: NonNullable<IFaceStage["lightCigarette"]> = {
  ...VISIT,
  target: {
    type: "proportional",
    of: { type: "site", site: "mouth" },
    axes: "heading",
    z: { metres: 0.1 },
  },
};

const DEFAULT_CHECK_WATCH: NonNullable<IFaceStage["checkWatch"]> = {
  ...VISIT,
  target: {
    type: "proportional",
    of: { type: "link", link: "chest" },
    axes: "heading",
    x: { shares: { shoulderHalfWidth: 0.4 } },
    y: { metres: 0.05 },
    z: { shares: { forearm: 0.85 } },
  },
};

const DEFAULT_CHECK_PHONE: NonNullable<IFaceStage["checkPhone"]> = {
  ...VISIT,
  head: 18,
  target: {
    type: "proportional",
    of: { type: "link", link: "chest" },
    axes: "heading",
    x: { shares: { shoulderHalfWidth: -0.5 } },
    y: { metres: -0.05 },
    z: { shares: { forearm: 0.9 } },
    facing: {
      y: { x: 0, y: 0, z: -1 },
      z: { x: 0, y: 1, z: 0 },
    },
  },
};

const DEFAULT_SELFIE: NonNullable<IFaceStage["selfie"]> = {
  ...VISIT,
  target: {
    type: "proportional",
    of: { type: "link", link: "chest" },
    axes: "heading",
    x: { shares: { shoulderHalfWidth: -0.4 } },
    y: { metres: 0.15 },
    z: { shares: { forearm: 1.4 } },
    facing: {
      y: { x: 0, y: 0, z: -1 },
      z: { x: 0, y: 1, z: 0 },
    },
  },
};

const DEFAULT_FAN_SELF: NonNullable<IFaceStage["fanSelf"]> = {
  ...VISIT,
  hand: "right",
  strokeSeconds: 1.2,
  target: {
    type: "proportional",
    of: { type: "site", site: "cheekRight" },
    axes: "heading",
    x: { metres: -0.12 },
    z: { metres: 0.1 },
  },
  to: {
    type: "proportional",
    of: { type: "site", site: "cheekRight" },
    axes: "heading",
    x: { metres: -0.18 },
    y: { metres: 0.04 },
    z: { metres: 0.14 },
  },
};
