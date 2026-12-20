import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanExpression } from "../../../templates/everyday/tasks/AutoMovieMotionHumanExpression";
import { AutoMovieMotionHumanRitual } from "../../../templates/everyday/tasks/AutoMovieMotionHumanRitual";
import { AutoMovieMotionHumanStandingTransitions } from "../../../templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * Devotional acts, voiced expressions and the standing-to-floor transitions.
 * Each publishes its stated events in order; the sign of the cross touches the
 * shoulders in its rite's order; a returning kneel stands again.
 */
export function mannerFeatures(): readonly IMotionFeatureCase[] {
  const order = (...events: string[]): IMotionFeatureCase["promises"] => [
    { type: "order", instants: events },
  ];
  return [
    play(
      "ritual-sign-of-cross-latin",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "cross",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 22, column: 9 },
        ...AutoMovieMotionHumanRitual.signOfCross({}),
      }),
      order("forehead", "sternum", "shoulderLeft", "shoulderRight"),
    ),
    play(
      "ritual-sign-of-cross-byzantine",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "cross",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 31, column: 9 },
        ...AutoMovieMotionHumanRitual.signOfCross({ rite: "byzantine" }),
      }),
      order("forehead", "sternum", "shoulderRight", "shoulderLeft"),
    ),
    play(
      "ritual-genuflect",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "genuflect",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 40, column: 9 },
        ...AutoMovieMotionHumanRitual.genuflect({}),
      }),
      [
        ...order("stepBack", "kneeContact", "settled", "kneeOff", "stood"),
        { type: "end", base: "standing" },
      ],
    ),
    play(
      "transition-kneel-briefly",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "kneel",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 52, column: 9 },
        ...AutoMovieMotionHumanStandingTransitions.kneelBriefly({}),
      }),
      [
        ...order("kneeContact", "settled", "stood"),
        { type: "end", base: "standing" },
      ],
    ),
    play(
      "transition-squat-sit",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "squat",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 64, column: 9 },
        ...AutoMovieMotionHumanStandingTransitions.squatSit({}),
      }),
      [
        ...order("descend", "lowest", "ascend"),
        { type: "end", base: "standing" },
      ],
    ),
    play(
      "expression-laugh",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "laugh",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 76, column: 9 },
        ...AutoMovieMotionHumanExpression.laugh({}),
      }),
      [...order("voice", "recover"), { type: "end", base: "standing" }],
    ),
    play(
      "expression-cry",
      AutoMovieMotionHumanChain.subject("a").play({
        id: "cry",
        location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 85, column: 9 },
        ...AutoMovieMotionHumanExpression.cry({}),
      }),
      [...order("cover", "release"), { type: "end", base: "standing" }],
    ),
    ...(["scream", "shout"] as const).map((kind) =>
      play(
        `expression-vocalize-${kind}`,
        AutoMovieMotionHumanChain.subject("a").play({
          id: "vocalize",
          location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 95, column: 11 },
          ...AutoMovieMotionHumanExpression.vocalize({ kind }),
        }),
        [...order("voice", "recover"), { type: "end", base: "standing" }],
      ),
    ),
    ...(["head", "chest", "back", "neck"] as const).map((site) =>
      play(
        `expression-pain-clutch-${site}`,
        AutoMovieMotionHumanChain.subject("a").play({
          id: "clutch",
          location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 106, column: 11 },
          ...AutoMovieMotionHumanExpression.painClutch({ site }),
        }),
        [...order("grip", "release"), { type: "end", base: "standing" }],
      ),
    ),
  ];
}

/** One act by one standing performer. */
function play(
  name: string,
  chain: AutoMovieMotionHumanChainCore,
  promises: IMotionFeatureCase["promises"],
): IMotionFeatureCase {
  return {
    name,
    location: { file: "packages/motions/src/executable/cases/feature/mannerFeatures.ts", line: 123, column: 5 },
    performers: [{ subject: "a", body: "m-average" }],
    composition: chain,
    promises,
  };
}
