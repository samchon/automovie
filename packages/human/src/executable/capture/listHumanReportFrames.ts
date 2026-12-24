import type {
  AutoMovieExpressionPreset,
  IAutoMovieBlendshapeChannel,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import { HUMAN_CAPTURE_BODY_REGIONS } from "./HUMAN_CAPTURE_BODY_REGIONS";
import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import { HUMAN_CAPTURE_POSE_MATRIX } from "./HUMAN_CAPTURE_POSE_MATRIX";
import type { IHumanCaptureActionPlan } from "./IHumanCaptureActionPlan";
import type { IHumanCaptureBodyRegion } from "./IHumanCaptureBodyRegion";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { listHumanCaptureBodyCombinations } from "./listHumanCaptureBodyCombinations";
import { prepareHumanCapturePose } from "./prepareHumanCapturePose";

/** Keep the original report seconds stable when appending inspection views. */
export function listHumanReportFrames(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "skeleton" | "jointAxes" | "restFrames">,
): IHumanCaptureActionPlan {
  const { skeleton }: typeof prepared = prepared;
  const poseOf: ReturnType<typeof prepareHumanCapturePose> = prepareHumanCapturePose(prepared);
  const entries: IHumanCapturePoseEntry[] = listHumanCaptureBodyCombinations(
    skeleton,
  );
  const plan: IHumanCaptureActionPlan = { frames: [], sweep: [] };
  function pose(
    name: string,
    view: number,
    focus: "body" | IHumanCaptureBodyRegion = "body",
  ): void {
    const entry: IHumanCapturePoseEntry | undefined =
      entries.find((row: IHumanCapturePoseEntry): boolean => row.name === name) ??
      HUMAN_CAPTURE_POSE_MATRIX.find((row: IHumanCapturePoseEntry): boolean => row.name === name);
    if (entry === undefined) throw new Error(`Missing report pose ${name}.`);
    if (focus === "body")
      plan.sweep.push({ entry, entryIndex: plan.sweep.length });
    plan.frames.push({
      action: {
        name,
        sample: {
          pose: poseOf(entry.joints),
          expression: null,
        },
      },
      focus,
      view: HUMAN_CAPTURE_BODY_VIEWS[view]!,
    });
  }
  function face(
    name: string,
    preset: AutoMovieExpressionPreset,
    blendshapes: IAutoMovieBlendshapeChannel[] | null = null,
    focus: "face" | IHumanCaptureBodyRegion = "face",
  ): void {
    plan.frames.push({
      action: {
        name,
        sample: {
          pose: { skeleton: skeleton.id, root: null, joints: [] },
          expression: { preset, intensity: 1, blendshapes },
        },
      },
      focus,
      view: HUMAN_CAPTURE_BODY_VIEWS[0]!,
    });
  }

  pose("neutral", 0);
  pose("arm-overhead-flexion", 4);
  pose("arm-forward", 4);
  pose("elbow-full-flexion", 4);
  pose("spine-side-bend", 4);
  for (
    const preset of
    ["neutral", "happy", "angry", "sad", "surprised"] as const
  )
    face(preset, preset);

  pose("t-pose", 0);
  pose("arm-extension-behind-back", 5);
  pose("shoulder-flexion-twist-compound", 4);
  pose("forearm-twist-pronation-supination", 0);
  pose("spine-forward-bend-twist", 4);
  pose("spine-back-extension-arch", 2);
  pose("seated-90-90", 4);
  pose("hip-abduction", 0);
  pose("knee-full-flexion", 2);
  pose("athletic-sprint-compound", 4);
  const hand: IHumanCaptureBodyRegion = HUMAN_CAPTURE_BODY_REGIONS.find(
    (region: IHumanCaptureBodyRegion): boolean => region.name === "hand",
  )!;
  pose("fist", 2, hand);
  pose("hand-spread", 2, hand);

  // The original head-pivot crop trims the crown. Keep the new portraits
  // on one head-to-eye span, independent of jaw opening. At 35 degrees the
  // 0.55 m framing distance admits a 347 mm field at its centre.
  const portrait: IHumanCaptureBodyRegion = {
    name: "face",
    centre: "head",
    bones: ["leftEye", "rightEye"],
    span: true,
    distance: 0.55,
    views: ["front"],
  };
  function expression(
    name: string,
    channels: IAutoMovieBlendshapeChannel[],
  ): void {
    face(name, "neutral", channels, portrait);
  }
  // Artist-selected channel weights for this inspection, in subject laterality.
  face("blink", "blink", null, portrait);
  expression("left-wink-smile", [
    { channel: "eyeBlinkLeft", weight: 1 },
    { channel: "mouthSmileLeft", weight: 0.85 },
    { channel: "cheekSquintLeft", weight: 0.5 },
  ]);
  expression("right-wink-brow", [
    { channel: "eyeBlinkRight", weight: 1 },
    { channel: "browOuterUpLeft", weight: 0.9 },
  ]);
  expression("squint", [
    { channel: "eyeSquintLeft", weight: 1 },
    { channel: "eyeSquintRight", weight: 1 },
    { channel: "browDownLeft", weight: 0.7 },
    { channel: "browDownRight", weight: 0.7 },
  ]);
  expression("inner-brow-frown", [
    { channel: "browInnerUp", weight: 1 },
    { channel: "mouthFrownLeft", weight: 0.75 },
    { channel: "mouthFrownRight", weight: 0.75 },
  ]);
  expression("uneven-brows", [
    { channel: "browOuterUpRight", weight: 1 },
    { channel: "browDownLeft", weight: 0.8 },
    { channel: "eyeWideRight", weight: 0.5 },
  ]);
  expression("puffed-cheeks", [
    { channel: "cheekPuff", weight: 1 },
    { channel: "mouthPressLeft", weight: 0.6 },
    { channel: "mouthPressRight", weight: 0.6 },
  ]);
  expression("rounded-lips", [
    { channel: "mouthFunnel", weight: 1 },
    { channel: "jawOpen", weight: 0.25 },
  ]);
  expression("mouth-left", [
    { channel: "mouthLeft", weight: 1 },
    { channel: "mouthDimpleLeft", weight: 0.6 },
  ]);
  expression("nose-wrinkle", [
    { channel: "noseSneerLeft", weight: 1 },
    { channel: "noseSneerRight", weight: 1 },
    { channel: "cheekSquintRight", weight: 0.6 },
  ]);
  expression("open-jaw", [
    { channel: "jawOpen", weight: 0.65 },
    { channel: "mouthUpperUpLeft", weight: 0.4 },
    { channel: "mouthUpperUpRight", weight: 0.4 },
  ]);
  expression("open-grin", [
    { channel: "mouthSmileLeft", weight: 1 },
    { channel: "mouthSmileRight", weight: 1 },
    { channel: "jawOpen", weight: 0.32 },
    { channel: "eyeSquintLeft", weight: 0.45 },
    { channel: "eyeSquintRight", weight: 0.45 },
  ]);
  expression("half-squint", [
    { channel: "eyeSquintLeft", weight: 0.5 },
    { channel: "eyeSquintRight", weight: 0.5 },
    { channel: "browDownLeft", weight: 0.35 },
    { channel: "browDownRight", weight: 0.35 },
  ]);
  return plan;
}
