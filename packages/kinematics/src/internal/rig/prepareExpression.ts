import {
  AutoMovieGeometryExpressionPresetChannels as presets,
  AutoMovieGeometryModelValidationOperations as Model,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerMotion as Motion,
  IAutoMovieExpression,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

import { visemeChannels } from "./visemeChannels";

function unit(value: number): number {
  if (!Number.isFinite(value)) throw new RangeError("Expected a finite expression weight.");
  return Math.min(1, Math.max(0, value));
}

export function prepareExpression({
  expressionJoints = [], visemeJoints = [], visemeTargets,
}: Pick<Motion.IRig, "expressionJoints" | "visemeJoints" | "visemeTargets">) {
  const owned = new Set(visemeJoints.map((row) => row.joint));
  const shared = expressionJoints.map((row) => owned.has(row.joint));
  return (expression: IAutoMovieExpression | null, visemes?: IAutoMovieHumanVisemeWeights) => {
    const weights = new Map<string, number>();
    if (expression) {
      const intensity = unit(expression.intensity);
      if (expression.preset !== "neutral") {
        weights.set(expression.preset, intensity);
        for (const [name, factor] of presets[expression.preset] ?? [])
          weights.set(name, unit(intensity * factor));
      }
      for (const row of expression.blendshapes ?? []) weights.set(row.channel, unit(row.weight));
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
      for (const key of Model.VISEMES)
        if (key !== "sil") weights.set("viseme_" + key, unit(visemes?.[key] ?? 0));
      if (share > 0) for (const [i, row] of expressionJoints.entries())
        if (shared[i]) weights.set(row.channel, joints[i]!);
    } else if (visemes) {
      for (const [channel, total] of visemeChannels(visemes)) weights.set(channel, unit(total));
    }
    return { weights, joints };
  };
}
