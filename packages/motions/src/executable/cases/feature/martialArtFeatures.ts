import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanMartialArt } from "../../../templates/activity/sport/AutoMovieMotionHumanMartialArt";
import type { martialArtCases } from "../martialArtCases";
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
    ? { ...(stage.horseStance ?? DEFAULT_HORSE_STANCE), kind: "horseStance" }
    : kind === "chokuZuki"
      ? { ...(stage.chokuZuki ?? DEFAULT_CHOKU_ZUKI), kind: "chokuZuki" }
      : { ...(stage.taiChiPush ?? DEFAULT_TAI_CHI_PUSH), kind: "taiChiPush" };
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

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

const STANCE_STEP: AutoMovieMotionHumanMartialArt.IStep = {
  lead: "left",
  target: {
    type: "world",
    transform: { position: { x: 0.36, y: 0, z: 0.1 }, rotation: IDENTITY },
  },
  lift: 0.05,
  shift: 0.25,
  enter: 0.4,
  ready: {
    posture: {
      joints: {
        leftUpperLeg: { flexion: 35, abduction: 20 },
        rightUpperLeg: { flexion: 35, abduction: 20 },
        leftLowerLeg: { flexion: 45 },
        rightLowerLeg: { flexion: 45 },
      },
    },
  },
  exit: 0.4,
  settle: 0.25,
};

const DEFAULT_HORSE_STANCE: NonNullable<martialArtCases.IStage["horseStance"]> = {
  ...STANCE_STEP,
  hold: 0.8,
  hands: "fist",
};

const DEFAULT_CHOKU_ZUKI: NonNullable<martialArtCases.IStage["chokuZuki"]> = {
  ...STANCE_STEP,
  count: 4,
  extend: 0.28,
  pause: 0.15,
  left: {
    posture: {
      joints: {
        leftUpperArm: { flexion: 85 },
        leftLowerArm: { flexion: 5 },
        rightUpperArm: { flexion: -15 },
        rightLowerArm: { flexion: 95 },
      },
    },
  },
  right: {
    posture: {
      joints: {
        rightUpperArm: { flexion: 85 },
        rightLowerArm: { flexion: 5 },
        leftUpperArm: { flexion: -15 },
        leftLowerArm: { flexion: 95 },
      },
    },
  },
};

const DEFAULT_TAI_CHI_PUSH: NonNullable<martialArtCases.IStage["taiChiPush"]> = {
  ...STANCE_STEP,
  push: 1.4,
  draw: 1.4,
  extended: {
    posture: {
      joints: {
        leftUpperArm: { flexion: 75 },
        leftLowerArm: { flexion: 20 },
        rightUpperArm: { flexion: 75 },
        rightLowerArm: { flexion: 20 },
      },
    },
  },
};
