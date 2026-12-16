import type { AutoMovieExpressionPreset, IAutoMovieSkeleton } from "@automovie/interface";

import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import type { IHumanCaptureActionPlan } from "./IHumanCaptureActionPlan";
import type { IHumanCapturePoseEntry } from "./IHumanCapturePoseEntry";
import { listHumanCaptureBodyCombinations } from "./listHumanCaptureBodyCombinations";

/** Compare body poses at one scale and facial presets from the same front camera. */
export function listHumanReportFrames(skeleton: IAutoMovieSkeleton): IHumanCaptureActionPlan {
  const entries: IHumanCapturePoseEntry[] = listHumanCaptureBodyCombinations(skeleton);
  const plan: IHumanCaptureActionPlan = { frames: [], sweep: [] };
  for (const entry of entries) {
    if (!["neutral", "arm-overhead-flexion", "arm-forward", "elbow-full-flexion", "spine-side-bend"].includes(entry.name))
      continue;
    plan.sweep.push({ entry, entryIndex: plan.sweep.length });
    plan.frames.push({
      action: {
        name: entry.name,
        sample: {
          pose: { skeleton: skeleton.id, root: null, joints: [...entry.joints] },
          expression: null,
        },
      },
      focus: "body",
      view: HUMAN_CAPTURE_BODY_VIEWS[entry.name === "neutral" ? 0 : 4]!,
    });
  }
  const presets: AutoMovieExpressionPreset[] = ["neutral", "happy", "angry", "sad", "surprised"];
  for (const preset of presets)
    plan.frames.push({
      action: {
        name: preset,
        sample: {
          pose: { skeleton: skeleton.id, root: null, joints: [] },
          expression: { preset, intensity: 1, blendshapes: null },
        },
      },
      focus: "face",
      view: HUMAN_CAPTURE_BODY_VIEWS[0]!,
    });
  return plan;
}
