import type {
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_EXPRESSIONS } from "../../internal/face-channels/HUMAN_EXPRESSIONS";
import { HUMAN_FACE_BASE_NAMES } from "../../internal/face-channels/HUMAN_FACE_BASE_NAMES";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";

/**
 * Preserve the full-strength sweep, then exercise partial and combined inputs.
 *
 * Blink and gaze are listed as the channels of their expressions.
 */
export function listHumanCaptureExpressionActions(
  skeleton: string,
  extra: readonly string[],
  selection: "all" | "blink" = "all",
): IHumanCaptureAction[] {
  const pose: IAutoMoviePose = { skeleton, root: null, joints: [] };
  const actions: IHumanCaptureAction[] = [
    { name: "neutral", sample: { pose, expression: null } },
  ];
  function add(
    name: string,
    preset: string,
    blendshapes: IAutoMovieBlendshapeChannel[] | null,
    intensity: number = 1,
  ): void {
    const expression: IAutoMovieExpression = { preset, intensity, blendshapes };
    actions.push({ name, sample: { pose, expression } });
  }
  function sweep(weight: number): void {
    for (const channel of HUMAN_FACE_BASE_NAMES)
      add(`${channel} ${weight}`, "neutral", [{ channel, weight }]);
  }
  if (selection === "blink") {
    for (const weight of [0.25, 0.5, 0.75, 1])
      add(`blink ${weight}`, "blink", null, weight);
    return actions;
  }
  sweep(1);
  for (const target of extra)
    actions.push({
      name: target,
      sample: { pose, expression: null },
      target,
    });
  for (const preset of Object.keys(HUMAN_EXPRESSIONS))
    add(`preset ${preset}`, preset, null);
  sweep(0.5);
  for (const weight of [0.25, 0.5, 0.75])
    add(`blink ${weight}`, "blink", null, weight);
  for (const field of ["Wide", "Squint"] as const)
    add(`bilateral ${field}`, "neutral", [
      { channel: `eye${field}Left`, weight: 1 },
      { channel: `eye${field}Right`, weight: 1 },
    ]);
  const emotions: readonly string[] = [
    "happy",
    "angry",
    "sad",
    "relaxed",
    "surprised",
  ];
  function channels(preset: string): IAutoMovieBlendshapeChannel[] {
    return (HUMAN_EXPRESSIONS[preset] ?? []).map(([channel, weight]) => ({ channel, weight }));
  }
  const blink: IAutoMovieBlendshapeChannel[] = channels("blink");
  for (const emotion of emotions) add(`${emotion} blink`, emotion, blink);
  for (const gaze of ["lookUp", "lookDown", "lookLeft", "lookRight"] as const) {
    const direction: IAutoMovieBlendshapeChannel[] = channels(gaze);
    const closed: IAutoMovieBlendshapeChannel[] = [...direction, ...blink];
    if (gaze === "lookDown") add("downward blink", "neutral", closed);
    for (const emotion of emotions) {
      add(`${emotion} ${gaze}`, emotion, direction);
      add(`${emotion} ${gaze} blink`, emotion, closed);
    }
  }
  return actions;
}
