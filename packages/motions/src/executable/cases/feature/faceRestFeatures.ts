import {
  AutoMovieArchetypeCigarette, AutoMovieArchetypeLighter, AutoMovieArchetypeMakeupItem, AutoMovieArchetypeTissue,
} from "@automovie/archetypes";
import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanRest,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanFace } from "../../../templates/everyday/tasks/AutoMovieMotionHumanFace";
import { AutoMovieMotionHumanRest } from "../../../templates/everyday/tasks/AutoMovieMotionHumanRest";
import { socialActCase } from "../internal/socialActCase";
import { actingDuring, actingEvent } from "./actingCase";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePoint } from "./IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

interface IFaceStage {
  rubEyes?: Omit<AutoMovieMotionHumanFace.IRubEyes, "hand" | "eye">;
  applyCream?: Omit<Parameters<typeof AutoMovieMotionHumanFace.applyCream>[0], "subject" | "hand" | "prop" | "point">;
  blowNose?: Omit<Parameters<typeof AutoMovieMotionHumanFace.blowNose>[0], "subject" | "head" | "hand" | "prop" | "point">;
  applyLipstick?: Omit<Parameters<typeof AutoMovieMotionHumanFace.applyLipstick>[0], "subject" | "hand" | "prop" | "point">;
  lightCigarette?: Omit<Parameters<typeof AutoMovieMotionHumanFace.lightCigarette>[0], "hand" | "prop" | "point">;
  checkWatch?: AutoMovieMotionHumanFace.IWatchFrame;
  checkPhone?: Omit<
    Exclude<Parameters<typeof AutoMovieMotionHumanFace.checkPhone>[0], AutoMovieMotionHumanFace.IReadPhone>, "hand" | "prop" | "point"
  >;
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
        ...(stage.rubEyes ?? DEFAULT_RUB_EYES), hand: "right",
      }),
      "atEyes",
      rubbed("rightEye", { x: -1, y: 0, z: 0 }),
    ),
    habit(
      "face-rub-other-eye",
      () => AutoMovieMotionHumanFace.rubEyes({
        ...(stage.rubEyes ?? DEFAULT_RUB_EYES), hand: "right", eye: "left",
      }),
      "atEyes",
      rubbed("leftEye", { x: 1, y: 0, z: 0 }),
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
        swung("palmRight", { x: 0, y: 1, z: 0 }, DEFAULT_APPLY_CREAM.strokes, 0.02),
        swung("palmLeft", { x: 0, y: 1, z: 0 }, DEFAULT_APPLY_CREAM.strokes, 0.02),
        // They come back to the cheeks and rest there.
        meets("palmRight", "cheekRight", "taskEnd"),
        meets("palmLeft", "cheekLeft", "taskEnd"),
      ],
    ),
    habit(
      "face-blow-nose",
      () => AutoMovieMotionHumanFace.blowNose({
        ...(stage.blowNose ?? DEFAULT_BLOW_NOSE), subject: "a", hand: "right", head: 20,
      }),
      "atNose",
      [
        meets("palmRight", "nose", "atNose"),
        {
          type: "bend", bone: "head", axis: "flexion", minimum: 15, during: { type: "at", instants: ["atNose"] },
        },
      ],
    ),
    habit(
      "face-apply-lipstick",
      () => AutoMovieMotionHumanFace.applyLipstick({
        ...(stage.applyLipstick ?? DEFAULT_APPLY_LIPSTICK), subject: "a", hand: "right",
      }),
      "atMouth",
      [
        meets("indexTipRight", "mouth", "atMouth"),
        swung("indexTipRight", { x: 1, y: 0, z: 0 }, DEFAULT_APPLY_LIPSTICK.strokes, 0.02),
      ],
    ),
    held(
      "face-lip-brush",
      socialActCase.inHand("brush", AutoMovieArchetypeMakeupItem.create({
        location: here(), kind: "makeupBrush", ...AutoMovieArchetypeMakeupItem.REFERENCE.makeupBrush,
      }), "right", "grip"),
      () => AutoMovieMotionHumanFace.applyLipstick({
        ...(stage.applyLipstick ?? DEFAULT_APPLY_LIPSTICK), subject: "a", hand: "right", prop: "brush", point: "tip",
      }),
      "atMouth",
      [
        ...["atMouth", "taskEnd"].map((instant): IMotionFeaturePromise => ({
          type: "meet", a: { type: "site", prop: "brush", site: "tip" }, b: { type: "region", region: "mouth" },
          during: { type: "at", instants: [actingEvent(instant)] },
        })),
        {
          type: "swings", point: { type: "site", prop: "brush", site: "tip" }, along: { x: 1, y: 0, z: 0 },
          count: DEFAULT_APPLY_LIPSTICK.strokes, least: 0.02, during: actingDuring("atMouth", "taskEnd"),
        },
      ],
    ),
    held(
      "face-blow-nose-tissue",
      socialActCase.inHand("tissue", AutoMovieArchetypeTissue.create({
        location: here(), id: "tissue", length: 0.2, width: 0.2, thickness: 0.0004, mass: 0.0016,
      }), "right", "grip"),
      () => AutoMovieMotionHumanFace.blowNose({
        ...(stage.blowNose ?? DEFAULT_BLOW_NOSE), subject: "a", hand: "right", head: 20, prop: "tissue", point: "face",
      }),
      "atNose",
      [{
        type: "meet", a: { type: "site", prop: "tissue", site: "face" }, b: { type: "region", region: "nose" },
        during: actingDuring("atNose", "release"),
      }],
    ),
    held(
      "face-smoke",
      socialActCase.inHand("cigarette", AutoMovieArchetypeCigarette.create({
        location: here(), id: "cigarette", length: 0.084, diameter: 0.0079, filter: 0.025, mass: 0.0009,
      }, 1), "right", "grip"),
      () => AutoMovieMotionHumanFace.smoke({
        approach: 0.6, recover: 0.6, hand: "right", prop: "cigarette", point: "mouth",
      }),
      "atMouth",
      [
        {
          type: "meet", a: { type: "site", prop: "cigarette", site: "mouth" }, b: { type: "region", region: "mouth" },
          during: actingDuring("atMouth", "release"),
        },
        // The puff lasts as long as the measured ones.
        { type: "last", from: actingEvent("atMouth"), to: actingEvent("release"), minimum: 1.6, maximum: 2.1 },
      ],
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
    held(
      "face-light-cigarette-lighter",
      socialActCase.inHand("lighter", AutoMovieArchetypeLighter.create({
        location: here(), id: "lighter", model: "J26",
      }), "right", "grip", { wheel: 60, valve: 0 }),
      () => AutoMovieMotionHumanFace.lightCigarette({
        ...(stage.lightCigarette ?? DEFAULT_LIGHT_CIGARETTE), hand: "right", prop: "lighter", point: "flame",
      }),
      "atFlame",
      [
        {
          type: "apart", a: { type: "site", prop: "lighter", site: "flame" }, b: { type: "region", region: "mouth" },
          during: actingDuring("atFlame", "release"), minimum: 0.09, maximum: 0.11,
        },
        {
          type: "faces", point: { type: "site", prop: "lighter", site: "flame" }, toward: { x: 0, y: 1, z: 0 },
          during: actingDuring("atFlame", "release"), maximum: 10,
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
      "atFace",
      [
        raised("rightHand", "atFace"),
        // Half of the first round trip of six.
        {
          type: "travel", point: { type: "region", region: "palmRight" }, from: "atFace",
          to: { type: "share", from: "atFace", to: "taskEnd", share: 1 / 12 }, minimum: 0.05,
        },
      ],
    ),
    ...(["side", "pocket", "hip", "chinRest"] as const).map(
      (place): IMotionFeatureCase =>
        rest(`rest-${place}`, { left: place, right: place }),
    ),
    rest("rest-crossed", { left: "crossed", right: "crossed", close: 0.2 }),
    rest("rest-claspedFront", { left: "claspedFront", right: "claspedFront" }),
    rest("rest-claspedBehind", { left: "claspedBehind", right: "claspedBehind" }),
    rest("rest-behindHead", { left: "behindHead", right: "behindHead" }),
  ];
}

/** A place on a hand goes out and comes back once for each stroke. */
function swung(
  region: AutoMovieHumanoidRegion, along: IAutoMovieVector3, count: number, least: number,
): IMotionFeaturePromise {
  return {
    type: "swings", point: { type: "region", region }, along, count, least,
    during: { type: "between", from: "ready", to: "taskEnd" },
  };
}

/** One face habit with a tool that the hand has from the first second. */
function held(
  name: string,
  tool: IAutoMovieMotionPerformance.IProp,
  play: () => IAutoMovieMotionHumanPlay,
  arrival: string,
  seen: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return socialActCase({
    name, performers: socialActCase.ONE, props: [tool], order: [arrival, "release", "end"], tracks: [["a", "act", play]], seen,
  });
}

/** One face habit from quiet standing, its arm coming back to where it was. */
function habit(
  name: string,
  play: () => IAutoMovieMotionHumanPlay,
  arrival: string,
  promises: IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [PERFORMER],
    get composition() {
      return AutoMovieMotionHumanChain.subject("a").play({
        id: "habit",
        location: here(),
        ...play(),
      });
    },
    promises: [
      { type: "order", instants: [{ type: "film", bound: "start" }, arrival, { type: "film", bound: "end" }] },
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
  params: IAutoMovieMotionHumanRest.IParams & AutoMovieMotionHumanRest.IClosing,
): IMotionFeatureCase {
  const claspedBehind = params.left === "claspedBehind";
  return {
    name,
    location: here(),
    performers: [PERFORMER],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      id: "rest",
      location: here(),
      ...AutoMovieMotionHumanRest.rest({
        ...params,
        hold: 1,
        approach: 0.45,
        ...(claspedBehind ? { lower: 0.3 } : {}),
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

/** The index pad stays before the eye through the strokes and goes out along the lid once for each. */
function rubbed(bone: "leftEye" | "rightEye", out: IAutoMovieVector3): IMotionFeaturePromise[] {
  const pad: IMotionFeaturePoint = { type: "region", region: "indexPadRight" };
  const during: IMotionFeatureCase.IBetween = { type: "between", from: "atEyes", to: "taskEnd" };
  return [
    { type: "show", channel: bone === "leftEye" ? "eyeBlinkLeft" : "eyeBlinkRight", minimum: 0.9, during },
    // The lid is 12 mm before the middle of the eye and 12 mm long to either side.
    { type: "apart", a: pad, b: { type: "joint", bone }, during, maximum: 0.025 },
    { type: "swings", point: pad, along: out, count: DEFAULT_RUB_EYES.strokes, least: 0.015, during },
  ];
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
  strokes: 2,
  strokeSeconds: 0.5,
};

const DEFAULT_APPLY_CREAM: NonNullable<IFaceStage["applyCream"]> = {
  ...VISIT,
  strokes: 2,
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
  strokes: 1,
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
  strokes: 6,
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
