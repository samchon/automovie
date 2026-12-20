import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanExpression } from "../../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { AutoMovieMotionHumanRitual } from "../../../templates/everyday/tasks/AutoMovieMotionHumanRitual";
import { AutoMovieMotionHumanStandingTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions";
import { need } from "./MissingMotionFeatureInput";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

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
    // The sign-of-cross contract assigns the right hand to an omitted hand.
    play(
      "ritual-sign-of-cross-latin",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "cross",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 36, column: 9 },
        ...AutoMovieMotionHumanRitual.signOfCross({ hand: "right", rite: "latin" }),
      }),
      order("forehead", "sternum", "shoulderLeft", "shoulderRight"),
    ),
    play(
      "ritual-sign-of-cross-byzantine",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "cross",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 45, column: 9 },
        ...AutoMovieMotionHumanRitual.signOfCross({ hand: "right", rite: "byzantine" }),
      }),
      order("forehead", "sternum", "shoulderRight", "shoulderLeft"),
    ),
    play(
      "ritual-genuflect",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "genuflect",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 54, column: 9 },
        ...AutoMovieMotionHumanRitual.genuflect(need(stage.genuflect, "Genuflection needs step, lower, settle and posture.")),
      }),
      [
        ...order("stepBack", "kneeContact", "settled", "kneeOff", "stood"),
        { type: "end", base: "standing" },
      ],
    ),
    play(
      "transition-kneel-briefly",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "kneel",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 66, column: 9 },
        ...AutoMovieMotionHumanStandingTransitions.kneelBriefly(need(stage.kneel, "Kneeling needs support, timing and posture.")),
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
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 78, column: 9 },
        ...AutoMovieMotionHumanStandingTransitions.squatSit(need(stage.squat, "Squat needs depth, pitch, descent and ascent.")),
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
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 90, column: 9 },
        ...AutoMovieMotionHumanExpression.laugh(need(stage.laugh, "Laughter needs approach, recovery and voiced pulses.")),
      }),
      [...order("voice", "recover"), { type: "end", base: "standing" }],
    ),
    play(
      "expression-cry",
      () => AutoMovieMotionHumanChain.subject("a").play({
        id: "cry",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 99, column: 9 },
        ...AutoMovieMotionHumanExpression.cry(need(stage.cry, "Crying needs approach, recovery and sob pulses.")),
      }),
      [...order("cover", "release"), { type: "end", base: "standing" }],
    ),
    ...(["scream", "shout"] as const).map((kind) =>
      play(
        `expression-vocalize-${kind}`,
        () => AutoMovieMotionHumanChain.subject("a").play({
          id: "vocalize",
          location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 109, column: 11 },
          ...AutoMovieMotionHumanExpression.vocalize({ ...need(stage.voice?.[kind], `${kind} needs timing and jaw and head angles.`), kind }),
        }),
        [...order("voice", "recover"), { type: "end", base: "standing" }],
      ),
    ),
    ...(["head", "chest", "back", "neck"] as const).map((site) =>
      play(
        `expression-pain-clutch-${site}`,
        () => AutoMovieMotionHumanChain.subject("a").play({
          id: "clutch",
          location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 120, column: 11 },
          ...AutoMovieMotionHumanExpression.painClutch(site === "back"
            ? { ...need(stage.pain?.back, "Back clutch needs hand, timing, guard and turn."), site }
            : { ...need(stage.pain?.[site], `${site} clutch needs hand, timing and guard.`), site }),
        }),
        [...order("grip", "release"), { type: "end", base: "standing" }],
      ),
    ),
  ];
}

/** One act by one standing performer. */
function play(
  name: string,
  chain: () => AutoMovieMotionHumanChainCore,
  promises: IMotionFeatureCase["promises"],
): IMotionFeatureCase {
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 139, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    get composition() { return chain(); },
    promises,
  };
}
