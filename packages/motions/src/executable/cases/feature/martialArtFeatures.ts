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
      location: { file: "packages/motions/src/executable/cases/feature/martialArtFeatures.ts", line: 14, column: 7 },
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
      location: { file: "packages/motions/src/executable/cases/feature/martialArtFeatures.ts", line: 34, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      composition: form("chokuZuki"),
      promises: [
        { type: "order", instants: [at("ready"), at("relax")] },
      ],
    },
    {
      name: "martial-tai-chi-push",
      location: { file: "packages/motions/src/executable/cases/feature/martialArtFeatures.ts", line: 43, column: 7 },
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
    id: "martialArt",
    location: { file: "packages/motions/src/executable/cases/feature/martialArtFeatures.ts", line: 59, column: 5 },
    ...AutoMovieMotionHumanMartialArt.martialArt({ kind }),
  });
}

/** An event of the form. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "martialArt" };
}
