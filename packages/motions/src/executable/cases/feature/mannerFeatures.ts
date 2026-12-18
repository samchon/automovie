import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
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
        name: "cross",
        template: AutoMovieMotionHumanRitual.signOfCross,
        params: {},
      }),
      order("forehead", "sternum", "shoulderLeft", "shoulderRight"),
    ),
    play(
      "ritual-sign-of-cross-byzantine",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "cross",
        template: AutoMovieMotionHumanRitual.signOfCross,
        params: { rite: "byzantine" },
      }),
      order("forehead", "sternum", "shoulderRight", "shoulderLeft"),
    ),
    play(
      "ritual-genuflect",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "genuflect",
        template: AutoMovieMotionHumanRitual.genuflect,
        params: {},
      }),
      [
        ...order("stepBack", "kneeContact", "settled", "kneeOff", "stood"),
        { type: "end", base: "standing" },
      ],
    ),
    play(
      "transition-kneel-briefly",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "kneel",
        template: AutoMovieMotionHumanStandingTransitions.kneelBriefly,
        params: {},
      }),
      [
        ...order("kneeContact", "settled", "stood"),
        { type: "end", base: "standing" },
      ],
    ),
    play(
      "transition-squat-sit",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "squat",
        template: AutoMovieMotionHumanStandingTransitions.squatSit,
        params: {},
      }),
      [
        ...order("descend", "lowest", "ascend"),
        { type: "end", base: "standing" },
      ],
    ),
    play(
      "expression-laugh",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "laugh",
        template: AutoMovieMotionHumanExpression.laugh,
        params: {},
      }),
      [...order("voice", "recover"), { type: "end", base: "standing" }],
    ),
    play(
      "expression-cry",
      AutoMovieMotionHumanChain.subject("a").play({
        name: "cry",
        template: AutoMovieMotionHumanExpression.cry,
        params: {},
      }),
      [...order("cover", "release"), { type: "end", base: "standing" }],
    ),
    ...(["scream", "shout"] as const).map((kind) =>
      play(
        `expression-vocalize-${kind}`,
        AutoMovieMotionHumanChain.subject("a").play({
          name: "vocalize",
          template: AutoMovieMotionHumanExpression.vocalize,
          params: { kind },
        }),
        [...order("voice", "recover"), { type: "end", base: "standing" }],
      ),
    ),
    ...(["head", "chest", "back", "neck"] as const).map((site) =>
      play(
        `expression-pain-clutch-${site}`,
        AutoMovieMotionHumanChain.subject("a").play({
          name: "clutch",
          template: AutoMovieMotionHumanExpression.painClutch,
          params: { site },
        }),
        [...order("grip", "release"), { type: "end", base: "standing" }],
      ),
    ),
  ];
}

/** One act by one standing performer. */
function play(
  name: string,
  chain: AutoMovieMotionHumanChain,
  promises: IMotionFeatureCase["promises"],
): IMotionFeatureCase {
  return {
    name,
    performers: [{ subject: "a", body: "m-average" }],
    composition: chain.node,
    promises,
  };
}
