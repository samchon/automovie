import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMartialArt } from "../../../templates/activity/sport/AutoMovieMotionHumanMartialArt";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A martial art from quiet standing: the horse stance holds with both knees
 * bent, the straight punches follow each other from the ready to the relax, and
 * the slow push ends with the hands ahead of the body.
 */
export function martialArtFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "martial-horse-stance",
      performers: [{ subject: "a", body: "m-average" }],
      composition: form("horseStance"),
      promises: [
        { type: "order", instants: [at("ready"), at("relax")] },
        // The knees stay bent through the hold, below a straight leg's 165
        // degrees inside.
        ...(["leftLowerLeg", "rightLowerLeg"] as const).map(
          (bone): IMotionFeatureCase["promises"][number] => ({
            type: "bend",
            bone,
            axis: "flexion",
            during: { type: "between", from: at("ready"), to: at("relax") },
            minimum: 15,
          }),
        ),
      ],
    },
    {
      name: "martial-choku-zuki",
      performers: [{ subject: "a", body: "m-average" }],
      composition: form("chokuZuki"),
      promises: [
        { type: "order", instants: [at("ready"), at("relax")] },
      ],
    },
    {
      name: "martial-tai-chi-push",
      performers: [{ subject: "a", body: "m-average" }],
      composition: form("taiChiPush"),
      promises: [
        { type: "order", instants: [at("ready"), at("stroke"), at("relax")] },
      ],
    },
  ];
}

/** The performer plays one form of the martial art. */
function form(
  kind: "horseStance" | "chokuZuki" | "taiChiPush",
): IMotionFeatureCase["composition"] {
  return AutoMovieMotionHumanChain.subject("a").play({
    name: "martialArt",
    template: AutoMovieMotionHumanMartialArt.martialArt,
    params: { kind },
  }).node;
}

/** An event of the form. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "martialArt" };
}
