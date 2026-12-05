import {
  AutoMovieArkitChannel,
  AutoMovieExpressionPreset,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  type IAutoMovieMotionSample,
} from "@automovie/interface";
import { prepareInterpolatePose } from "./prepareInterpolatePose";
import { preparePoseAtKey } from "./preparePoseAtKey";
import { prepareReadMotion } from "./prepareReadMotion";

function prepareInterpolateKeys(
  motion: IAutoMovieMotion,
): (
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
  index: number,
) => (u: number) => IAutoMovieMotionSample {
  const interpolatePose: ReturnType<typeof prepareInterpolatePose> =
    prepareInterpolatePose(motion.skeleton);
  return (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
    index: number,
  ): ((u: number) => IAutoMovieMotionSample) => {
    const pose: (u: number) => IAutoMoviePose = interpolatePose(lo, hi, index);
    const expression: (u: number) => IAutoMovieExpression | null =
      prepareInterpolateExpression(lo.expression, hi.expression);
    return (u: number): IAutoMovieMotionSample => ({
      pose: pose(u),
      expression: expression(u),
    });
  };
}

function prepareMotionSample(
  motion: IAutoMovieMotion,
): (key: IAutoMovieKeyframe) => IAutoMovieMotionSample {
  const pose: (key: IAutoMovieKeyframe) => IAutoMoviePose =
    preparePoseAtKey(motion);
  return (key: IAutoMovieKeyframe): IAutoMovieMotionSample => ({
    pose: pose(key),
    expression: key.expression,
  });
}

function prepareInterpolateExpression(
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
  if (ea.preset !== eb.preset)
    return (u: number): IAutoMovieExpression => (u < 0.5 ? ea : eb);
  const rise: number = eb.intensity - ea.intensity;
  const blendshapes: (u: number) => IAutoMovieBlendshapeChannel[] | null =
    prepareBlendChannels(ea, eb);
  return (u: number): IAutoMovieExpression => ({
    preset: ea.preset,
    intensity: ea.intensity + rise * u,
    blendshapes: blendshapes(u),
  });
}

/**
 * The rest expression of a preset: present but with zero intensity/channels.
 */
function neutralExpression(
  preset: AutoMovieExpressionPreset,
): IAutoMovieExpression {
  return {
    preset,
    intensity: 0,
    blendshapes: null,
  };
}

function prepareBlendChannels(
  a: IAutoMovieExpression,
  b: IAutoMovieExpression,
): (u: number) => IAutoMovieBlendshapeChannel[] | null {
  if (a.blendshapes === null && b.blendshapes === null) return (): null => null;
  // The channels in the order they first appear, each authored name resolved
  // here: the last weight `a` gives it and every weight `b` gives it.
  const listed: IAutoMovieBlendshapeChannel[] = [
    ...(a.blendshapes ?? []),
    ...(b.blendshapes ?? []),
  ];
  const blended: IBlendedChannel[] = listed
    .filter(
      (each: IAutoMovieBlendshapeChannel, place: number): boolean =>
        listed.findIndex(
          (first: IAutoMovieBlendshapeChannel): boolean =>
            first.channel === each.channel,
        ) === place,
    )
    .map(
      ({ channel }: IAutoMovieBlendshapeChannel): IBlendedChannel => ({
        channel,
        from:
          (a.blendshapes ?? [])
            .filter(
              (each: IAutoMovieBlendshapeChannel): boolean =>
                each.channel === channel,
            )
            .at(-1)?.weight ?? 0,
        to: (b.blendshapes ?? [])
          .filter(
            (each: IAutoMovieBlendshapeChannel): boolean =>
              each.channel === channel,
          )
          .map((each: IAutoMovieBlendshapeChannel): number => each.weight),
      }),
    );
  return (u: number): IAutoMovieBlendshapeChannel[] =>
    blended.map(
      ({ channel, from, to }: IBlendedChannel): IAutoMovieBlendshapeChannel => {
        let weight: number = from * (1 - u);
        for (const each of to) weight += each * u;
        return { channel, weight };
      },
    );
}

/** One channel between two keys: its near weight and its far weights. */
interface IBlendedChannel {
  channel: AutoMovieArkitChannel;
  from: number;
  to: readonly number[];
}

/**
 * Prepare caller-admitted clinical motion by seconds, using clamped or looping
 * clip time and the outgoing segment's easing. Ordered keyframes and valid
 * pose/easing data are validateMotion's premise. End samples shallowly share
 * frame data; interior samples interpolate joints, roots and expressions,
 * treating unauthored values as neutral.
 */
export function prepareSampleMotion(
  motion: IAutoMovieMotion,
): (t: number) => IAutoMovieMotionSample {
  return prepareReadMotion(
    motion,
    prepareMotionSample(motion),
    prepareInterpolateKeys(motion),
  );
}
