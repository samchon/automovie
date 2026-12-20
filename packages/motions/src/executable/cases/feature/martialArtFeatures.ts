import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMartialArt } from "../../../templates/activity/sport/AutoMovieMotionHumanMartialArt";
import type { martialArtCases } from "../martialArtCases";
import { need } from "./need";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A martial art from quiet standing: the horse stance holds with both knees
 * bent, the straight punches follow each other from the ready to the relax, and
 * the slow push ends with the hands ahead of the body.
 */
export function martialArtFeatures(stage: martialArtCases.IStage = {}): readonly IMotionFeatureCase[] {
  return [
    {
      name: "martial-horse-stance",
      location: { file: "packages/motions/src/executable/cases/feature/martialArtFeatures.ts", line: 16, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() { return form("horseStance", stage); },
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
      location: { file: "packages/motions/src/executable/cases/feature/martialArtFeatures.ts", line: 36, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() { return form("chokuZuki", stage); },
      promises: [
        { type: "order", instants: [at("ready"), at("relax")] },
      ],
    },
    {
      name: "martial-tai-chi-push",
      location: { file: "packages/motions/src/executable/cases/feature/martialArtFeatures.ts", line: 45, column: 7 },
      performers: [{ subject: "a", body: "m-average" }],
      get composition() { return form("taiChiPush", stage); },
      promises: [
        { type: "order", instants: [at("ready"), at("stroke"), at("relax")] },
      ],
    },
  ];
}

/** The performer plays one form of the martial art. */
function form(
  kind: "horseStance" | "chokuZuki" | "taiChiPush",
  stage: martialArtCases.IStage,
): IMotionFeatureCase["composition"] {
  const declaration: AutoMovieMotionHumanMartialArt.IForm = kind === "horseStance"
    ? { ...need(stage.horseStance, "Horse stance needs authored lead step, hold, hand shape and postures."), kind: "horseStance" }
    : kind === "chokuZuki"
      ? { ...need(stage.chokuZuki, "Choku zuki needs authored lead step, punch count, timings and postures."), kind: "chokuZuki" }
      : { ...need(stage.taiChiPush, "Tai chi push needs authored lead step, push and draw timings and postures."), kind: "taiChiPush" };
  return AutoMovieMotionHumanChain.subject("a").play({
    id: "martialArt",
    location: { file: "packages/motions/src/executable/cases/feature/martialArtFeatures.ts", line: 67, column: 5 },
    ...AutoMovieMotionHumanMartialArt.martialArt(declaration),
  });
}

/** An event of the form. */
function at(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "martialArt" };
}
