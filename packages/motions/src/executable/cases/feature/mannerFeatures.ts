import type { AutoMovieHumanoidRegion, AutoMovieHumanSide } from "@automovie/interface";

import { sided } from "../../../internal/social-act/sided";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanExpression } from "../../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { AutoMovieMotionHumanRitual } from "../../../templates/everyday/tasks/AutoMovieMotionHumanRitual";
import { AutoMovieMotionHumanStandingTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";
import type { IMotionFeaturePromise } from "./IMotionFeaturePromise";

type Pain = AutoMovieMotionHumanExpression.IPainClutch;
interface IMannerStage {
  genuflect?: Parameters<typeof AutoMovieMotionHumanRitual.genuflect>[0];
  kneel?: Parameters<typeof AutoMovieMotionHumanStandingTransitions.kneelBriefly>[0];
  squat?: Parameters<typeof AutoMovieMotionHumanStandingTransitions.squatSit>[0];
  laugh?: Parameters<typeof AutoMovieMotionHumanExpression.laugh>[0];
  cry?: Parameters<typeof AutoMovieMotionHumanExpression.cry>[0];
  voice?: Partial<Record<"scream" | "shout", Omit<AutoMovieMotionHumanExpression.IVocalize, "kind">>>;
  pain?: Partial<Record<"head" | "chest" | "neck", Omit<Pain, "site">>> & {
    back?: Omit<Extract<Pain, { site: "back" }>, "site">;
  };
}

/**
 * Devotional acts, voiced expressions and the standing-to-floor transitions.
 * Each publishes its stated events in order; the sign of the cross touches the
 * shoulders in its rite's order; a returning kneel stands again.
 */
export function mannerFeatures(stage: IMannerStage = {}): readonly IMotionFeatureCase[] {
  const order = (...events: string[]): IMotionFeatureCase["promises"] => [
    { type: "order", instants: events },
  ];
  return [
    play(
      "ritual-sign-of-cross-latin",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "cross",
        location: here(),
        ...AutoMovieMotionHumanRitual.signOfCross({ hand: "right", rite: "latin", approach: 0.45, touch: 0.35, recover: 0.45 }),
      }),
      [...order("forehead", "sternum", "shoulderLeft", "shoulderRight"), ...TOUCHES],
    ),
    play(
      "ritual-sign-of-cross-byzantine",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "cross",
        location: here(),
        ...AutoMovieMotionHumanRitual.signOfCross({ hand: "right", rite: "byzantine", approach: 0.45, touch: 0.35, recover: 0.45 }),
      }),
      [...order("forehead", "sternum", "shoulderRight", "shoulderLeft"), ...TOUCHES],
    ),
    play(
      "ritual-genuflect",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "genuflect",
        location: here(),
        ...AutoMovieMotionHumanRitual.genuflect(stage.genuflect ?? DEFAULT_GENUFLECT),
      }),
      [
        ...order("stepBack", "kneeContact", "settled", "kneeOff", "stood"),
        // The right knee alone comes down.
        { type: "contact", part: "rightLowerLeg", open: true, during: { type: "between", from: "kneeContact", to: "settled" } },
        { type: "contact", part: "rightLowerLeg", open: false, during: { type: "at", instants: ["stood"] } },
        { type: "contact", part: "leftLowerLeg", open: false, during: { type: "at", instants: ["kneeContact", "settled"] } },
        { type: "end", base: "standing" },
      ],
    ),
    play(
      "transition-kneel-briefly",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "kneel",
        location: here(),
        ...AutoMovieMotionHumanStandingTransitions.kneelBriefly(stage.kneel ?? DEFAULT_KNEEL),
      }),
      [
        ...order("kneeContact", "settled", "stood"),
        { type: "end", base: "standing" },
      ],
    ),
    play(
      "transition-squat-sit",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "squat",
        location: here(),
        ...AutoMovieMotionHumanStandingTransitions.squatSit(stage.squat ?? DEFAULT_SQUAT),
      }),
      [
        ...order("descend", "lowest", "ascend"),
        { type: "end", base: "standing" },
      ],
    ),
    play(
      "expression-laugh",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "laugh",
        location: here(),
        ...AutoMovieMotionHumanExpression.laugh(stage.laugh ?? DEFAULT_LAUGH),
      }),
      [...order("voice", "recover"), { type: "end", base: "standing" }],
    ),
    play(
      "expression-cry",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "cry",
        location: here(),
        ...AutoMovieMotionHumanExpression.cry(stage.cry ?? DEFAULT_CRY),
      }),
      [...order("cover", "release"), { type: "end", base: "standing" }],
    ),
    ...(["scream", "shout"] as const).map((kind) =>
      play(
        `expression-vocalize-${kind}`,
        () => AutoMovieMotionHumanChain.subject("a").play({
          id: "vocalize",
          location: here(),
          ...AutoMovieMotionHumanExpression.vocalize({ ...(stage.voice?.[kind] ?? DEFAULT_VOICE[kind]), kind }),
        }),
        [...order("voice", "recover"), { type: "end", base: "standing" }],
      ),
    ),
    ...(["head", "chest", "back", "neck"] as const).map((site) =>
      play(
        `expression-pain-clutch-${site}`,
        () => AutoMovieMotionHumanChain.subject("a").play({
          id: "clutch",
          location: here(),
          ...AutoMovieMotionHumanExpression.painClutch(site === "back"
            ? { ...(stage.pain?.back ?? DEFAULT_PAIN_BACK), site }
            : { ...(stage.pain?.[site] ?? DEFAULT_PAIN), site }),
        }),
        [
          ...order("grip", "release"), { type: "end", base: "standing" },
          sore(site, (site === "back" ? stage.pain?.back ?? DEFAULT_PAIN_BACK : stage.pain?.[site] ?? DEFAULT_PAIN).hand),
        ],
      ),
    ),
  ];
}

/** The hand is on the sore place all the while, its back at the loins and its palm elsewhere. */
function sore(site: Pain["site"], side: AutoMovieHumanSide): IMotionFeaturePromise {
  const place: AutoMovieHumanoidRegion = site === "back" ? "lowerBack"
    : site === "chest" ? "sternum" : sided(site === "head" ? "temple" : "neck", side);
  return {
    type: "meet", a: { type: "region", region: sided(site === "back" ? "handBack" : "palm", side) }, b: { type: "region", region: place },
    during: { type: "between", from: "grip", to: "release" },
  };
}

/** The middle finger lies on each place of the rite at the instant that bears its name. */
const TOUCHES: IMotionFeatureCase["promises"] = (["forehead", "sternum", "shoulderLeft", "shoulderRight"] as const).map((place) => ({
  type: "meet", a: { type: "region", region: "middlePadRight" }, b: { type: "region", region: place },
  during: { type: "at", instants: [place] },
}));

/** One act by one standing performer. */
function play(
  name: string,
  chain: () => AutoMovieMotionHumanChainCore,
  promises: IMotionFeatureCase["promises"],
): IMotionFeatureCase {
  return {
    name,
    location: here(),
    performers: [{ subject: "a", body: "m-average" }],
    get composition() { return chain(); },
    promises,
  };
}

const DEFAULT_GENUFLECT: NonNullable<IMannerStage["genuflect"]> = {
  step: 0.4,
  lower: 0.45,
  settle: 0.25,
  hands: 0.5,
  posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} },
};

const DEFAULT_KNEEL: NonNullable<IMannerStage["kneel"]> = {
  kind: "one",
  knee: "right",
  step: 0.4,
  lower: 0.45,
  settle: 0.25,
  hands: 0.5,
  hold: 1,
  posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} },
};

const DEFAULT_SQUAT: NonNullable<IMannerStage["squat"]> = {
  degrees: 120,
  pitch: 20,
  descend: 0.6,
  hold: 3,
  ascend: 0.6,
};

const DEFAULT_LAUGH: NonNullable<IMannerStage["laugh"]> = {
  approach: 0.2,
  recover: 0.3,
  pulses: [
    { duration: 0.35, peak: 0.15, angles: { jaw: [18, 0, 0], chest: [4, 0, 0], leftShoulder: [6, 0, 0], rightShoulder: [6, 0, 0] } },
    { duration: 0.35, peak: 0.15, angles: { jaw: [14, 0, 0], chest: [3, 0, 0], leftShoulder: [4, 0, 0], rightShoulder: [4, 0, 0] } },
  ],
};

const DEFAULT_CRY: NonNullable<IMannerStage["cry"]> = {
  hands: { action: "coverCheek", side: "right" },
  approach: 0.3,
  recover: 0.35,
  pulses: [
    { duration: 0.5, peak: 0.2, angles: { chest: [-5, 0, 0], leftShoulder: [8, 0, 0], rightShoulder: [8, 0, 0] } },
    { duration: 0.5, peak: 0.2, angles: { chest: [-4, 0, 0], leftShoulder: [6, 0, 0], rightShoulder: [6, 0, 0] } },
  ],
};

const DEFAULT_VOICE: Readonly<Record<"scream" | "shout", Omit<AutoMovieMotionHumanExpression.IVocalize, "kind">>> = {
  scream: { approach: 0.25, hold: 0.6, recover: 0.35, angles: { jaw: [30, 0, 0], head: [-10, 0, 0] } },
  shout: { approach: 0.25, hold: 0.6, recover: 0.35, angles: { jaw: [22, 0, 0], head: [-6, 0, 0] } },
};

const DEFAULT_PAIN: Omit<Extract<Pain, { site: "head" | "chest" | "neck" }>, "site"> = {
  hand: "right",
  approach: 0.35,
  hold: 0.6,
  recover: 0.4,
  guard: { spine: [10, 0, 0] },
};

const DEFAULT_PAIN_BACK: Omit<Extract<Pain, { site: "back" }>, "site"> = {
  ...DEFAULT_PAIN,
  turn: 0,
};
