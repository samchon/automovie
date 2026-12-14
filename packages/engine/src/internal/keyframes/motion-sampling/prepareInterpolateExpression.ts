import type {
  AutoMovieExpressionPreset,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
} from "@automovie/interface";

import { neutralExpression } from "./neutralExpression";
import { prepareBlendChannels } from "./prepareBlendChannels";

/**
 * Prepare the expression between two keys by the segment's share.
 */
export function prepareInterpolateExpression(
  a: IAutoMovieExpression | null,
  b: IAutoMovieExpression | null,
): (u: number) => IAutoMovieExpression | null {
  // `null` is the NEUTRAL side (intensity 0 of the authored preset), blended
  // toward like a resting joint axis (`lerpAxis` null → 0) or a resting
  // transform (`prepareLerpTransform` null → identity), the same "unauthored
  // side" convention this file uses everywhere else. An expression authored only
  // at the far keyframe therefore RAMPS in from neutral instead of popping to
  // full at the segment start, and one authored only at the near keyframe fades
  // out to neutral (#1245-round-2 R2-8). Only when neither side is authored is
  // there no expression to sample.
  if (a === null && b === null) return (): null => null;
  const ea: IAutoMovieExpression = a ?? neutralExpression(b!.preset);
  const eb: IAutoMovieExpression = b ?? neutralExpression(a!.preset);
  // Same preset → blend smoothly; differing presets → switch at the midpoint.
  const preset: AutoMovieExpressionPreset = ea.preset;
  if (preset !== eb.preset)
    return (u: number): IAutoMovieExpression => (u < 0.5 ? ea : eb);
  const start: number = ea.intensity;
  const rise: number = eb.intensity - start;
  const blendshapes: (u: number) => IAutoMovieBlendshapeChannel[] | null =
    prepareBlendChannels(ea, eb);
  return (u: number): IAutoMovieExpression => ({
    preset,
    intensity: start + rise * u,
    blendshapes: blendshapes(u),
  });
}
