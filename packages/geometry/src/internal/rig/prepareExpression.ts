import type {
  AutoMovieFacialControlChannel,
  IAutoMovieBlendshapeChannel,
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieExpression,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

import { EXPRESSION_PRESET_CHANNELS as presets } from "../expression-channels/EXPRESSION_PRESET_CHANNELS";
import { FACIAL_CHANNEL_PROJECTION } from "../expression-channels/FACIAL_CHANNEL_PROJECTION";
import { projectFacialChannels } from "../expression-channels/projectFacialChannels";
import { VISEMES } from "../dialogue-visemes/VISEMES";
import type { IExpressionChannels } from "./IExpressionChannels";
import { visemeChannels } from "./visemeChannels";

export function prepareExpression({
  expressionJoints = [], visemeJoints = [], visemeTargets, facialChannels = [],
}: Pick<Motion.IRig, "expressionJoints" | "visemeJoints" | "visemeTargets" | "facialChannels">): (
  expression: IAutoMovieExpression | null,
  visemes?: IAutoMovieHumanVisemeWeights,
) => IExpressionChannels {
  function unit(value: number): number {
    return Math.min(1, Math.max(0, value));
  }
  const owned = new Set(visemeJoints.map((row) => row.joint));
  const shared = expressionJoints.map((row) => owned.has(row.joint));
  const shaped: ReadonlySet<AutoMovieFacialControlChannel> = new Set(facialChannels);
  return (expression, visemes): IExpressionChannels => {
    // The face's own extra shapes return to rest when nothing states them.
    const weights = new Map<string, number>(facialChannels.map((channel) => [channel, 0]));
    let unmapped: IExpressionChannels["unmapped"] = [];
    function add(name: string, weight: number): void {
      weights.set(name, unit((weights.get(name) ?? 0) + weight));
    }
    if (expression) {
      for (const shown of [expression, expression.leaving]) {
        if (!shown || shown.preset === "neutral") continue;
        const intensity = unit(shown.intensity);
        weights.set(shown.preset, intensity);
        for (const [name, factor] of presets[shown.preset] ?? []) add(name, intensity * factor);
      }
      const lacking: IAutoMovieBlendshapeChannel[] = [];
      for (const row of expression.blendshapes ?? [])
        if (row.channel in FACIAL_CHANNEL_PROJECTION && !shaped.has(row.channel))
          lacking.push({ channel: row.channel, weight: unit(row.weight) });
        else weights.set(row.channel, unit(row.weight));
      // What the face has no shape for plays on its neighbours, over what they show.
      if (lacking.length) {
        const projected = projectFacialChannels(lacking, () => false);
        for (const { channel, weight } of projected.channels) add(channel, weight);
        unmapped = projected.unmapped;
      }
    }
    let share = 0;
    if (visemes) for (const [key, value] of Object.entries(visemes))
      if (key !== "sil") share += unit(value ?? 0);
    share = Math.min(1, share);
    const joints: number[] = [];
    for (const [i, row] of expressionJoints.entries())
      joints.push((weights.get(row.channel) ?? 0) * (shared[i] ? 1 - share : 1));
    for (const row of visemeJoints) joints.push(unit(visemes?.[row.viseme] ?? 0));
    if (visemeTargets) {
      for (const key of VISEMES)
        if (key !== "sil") weights.set("viseme_" + key, unit(visemes?.[key] ?? 0));
      if (share > 0) for (const [i, row] of expressionJoints.entries())
        if (shared[i]) weights.set(row.channel, joints[i]!);
    } else if (visemes) {
      for (const [channel, total] of visemeChannels(visemes)) weights.set(channel, unit(total));
    }
    return { weights, joints, unmapped };
  };
}
