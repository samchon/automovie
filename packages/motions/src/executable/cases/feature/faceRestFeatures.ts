import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
} from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanFace } from "../../../templates/everyday/tasks/AutoMovieMotionHumanFace";
import { AutoMovieMotionHumanRest } from "../../../templates/everyday/tasks/AutoMovieMotionHumanRest";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

/**
 * A hand brought to the face reaches the place its habit names, a lighter stops
 * short of the lips, a watch or a phone is raised, and resting hands stay where
 * they were put.
 */
export function faceRestFeatures(): readonly IMotionFeatureCase[] {
  return [
    habit(
      "face-rub-eyes",
      AutoMovieMotionHumanFace.rubEyes({}),
      "atEyes",
      [
        meets("indexTipRight", "noseBridge", "atEyes"),
        ],
    ),
    habit(
      "face-apply-cream",
      AutoMovieMotionHumanFace.applyCream({}),
      "atFace",
      [
        meets("palmRight", "cheekRight", "atFace"),
        meets("palmLeft", "cheekLeft", "atFace"),
        ],
    ),
    habit(
      "face-blow-nose",
      AutoMovieMotionHumanFace.blowNose({ head: 20 }),
      "atNose",
      [meets("palmRight", "nose", "atNose")],
    ),
    habit(
      "face-apply-lipstick",
      AutoMovieMotionHumanFace.applyLipstick({}),
      "atMouth",
      [meets("indexTipRight", "mouth", "atMouth")],
    ),
    habit(
      "face-light-cigarette",
      AutoMovieMotionHumanFace.lightCigarette({}),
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
      AutoMovieMotionHumanFace.checkWatch({}),
      "atWatch",
      [
        raised("leftHand", "atWatch"),
        ],
    ),
    habit(
      "face-check-phone",
      AutoMovieMotionHumanFace.checkPhone({}),
      "atSheet",
      [
        raised("rightHand", "atSheet"),
        ],
    ),
    habit(
      "face-selfie",
      AutoMovieMotionHumanFace.selfie({}),
      "atCamera",
      [
        raised("rightHand", "atCamera"),
        ],
    ),
    habit(
      "face-fan-self",
      AutoMovieMotionHumanFace.fanSelf({}),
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
  play: Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding">,
  arrival: string | undefined,
  promises: IMotionFeaturePromise[],
): IMotionFeatureCase {
  const composition: IMotionFeatureCase["composition"] =
    AutoMovieMotionHumanChain.subject("a").play({
      id: "habit",
      location: { file: "packages/motions/src/executable/cases/feature/faceRestFeatures.ts", line: 114, column: 7 },
      ...play,
    });
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/faceRestFeatures.ts", line: 119, column: 5 },
    performers: [PERFORMER],
    composition,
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
  params: Omit<Parameters<typeof AutoMovieMotionHumanRest.rest>[0], "hold">,
): IMotionFeatureCase {
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/faceRestFeatures.ts", line: 157, column: 5 },
    performers: [PERFORMER],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "rest",
      location: { file: "packages/motions/src/executable/cases/feature/faceRestFeatures.ts", line: 161, column: 7 },
      ...AutoMovieMotionHumanRest.rest({ ...params, hold: 1 }),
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
