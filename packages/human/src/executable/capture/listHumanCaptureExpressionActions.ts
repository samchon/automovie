import {
  AutoMovieGeometryArkitChannels,
  AutoMovieGeometryExpressionChannelsOperations as Channels,
  AutoMovieGeometryRigOperations as Rig,
} from "@automovie/geometry";
import type {
  AutoMovieArkitChannel,
  AutoMovieExpressionPreset,
  AutoMovieViseme,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_CAPTURE_EXPRESSION_PRESETS } from "./HUMAN_CAPTURE_EXPRESSION_PRESETS";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";

/**
 * Preserve the full-strength sweep, then exercise partial and combined inputs.
 *
 * Expand blink and gaze through the engine's preset table. A preset name is
 * also a morph name on some models, so retain only its ARKit rows as overrides.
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
    preset: AutoMovieExpressionPreset,
    blendshapes: IAutoMovieBlendshapeChannel[] | null,
    intensity: number = 1,
  ): void {
    const expression: IAutoMovieExpression = { preset, intensity, blendshapes };
    actions.push({ name, sample: { pose, expression } });
  }
  function sweep(weight: number): void {
    for (const channel of AutoMovieGeometryArkitChannels)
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
      ...(target.startsWith("viseme_")
        ? { visemes: { [target.slice("viseme_".length) as AutoMovieViseme]: 1 } }
        : { target }),
    });
  for (const preset of HUMAN_CAPTURE_EXPRESSION_PRESETS)
    add(`preset ${preset}`, preset, null);
  sweep(0.5);
  for (const weight of [0.25, 0.5, 0.75])
    add(`blink ${weight}`, "blink", null, weight);
  for (const field of ["Wide", "Squint"] as const)
    add(`bilateral ${field}`, "neutral", [
      { channel: `eye${field}Left`, weight: 1 },
      { channel: `eye${field}Right`, weight: 1 },
    ]);
  const emotions: readonly AutoMovieExpressionPreset[] = [
    "happy",
    "angry",
    "sad",
    "relaxed",
    "surprised",
  ];
  const expand: ReturnType<typeof Rig.prepareExpression> = Rig.prepareExpression({}, Channels.HUMAN_FACE_SHAPES);
  function channels(
    preset: AutoMovieExpressionPreset,
  ): IAutoMovieBlendshapeChannel[] {
    const overrides: IAutoMovieBlendshapeChannel[] = [];
    for (const [name, weight] of expand(
      {
        preset,
        intensity: 1,
        blendshapes: null,
      },
    ).weights) {
      const channel: AutoMovieArkitChannel = name as AutoMovieArkitChannel;
      if (AutoMovieGeometryArkitChannels.has(channel))
        overrides.push({ channel, weight });
    }
    return overrides;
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
