import { AutoMovieGeometryExpressionChannelsOperations as Channels } from "@automovie/geometry";
import type {
  AutoMovieFacialControlChannel as Channel,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
} from "@automovie/interface";

/**
 * Prepare the expression between two keys by the segment's share.
 *
 * Every channel runs in a line from the weight the one face shows to the weight
 * the other shows. An absent side is a neutral face, so an expression that only
 * one key states comes from rest or goes to it. Two presets cross: the one
 * leaves while the other comes. Null when neither side states an expression.
 */
export function prepareInterpolateExpression(
  a: IAutoMovieExpression | null,
  b: IAutoMovieExpression | null,
): (u: number) => IAutoMovieExpression | null {
  if (a === null && b === null) return (): null => null;
  const near: IFace = readFace(a);
  const far: IFace = readFace(b);

  // A preset runs its own channels in a line, so only the stated ones are listed.
  const stated: readonly Channel[] = [
    ...new Set([...near.stated.keys(), ...far.stated.keys()]),
  ];
  const lines: readonly { readonly channel: Channel; readonly from: number; readonly to: number }[] =
    stated.map((channel) => ({
      channel,
      from: weigh(near, channel),
      to: weigh(far, channel),
    }));
  const listed: boolean = (a?.blendshapes ?? b?.blendshapes ?? null) !== null;
  function blend(u: number): IAutoMovieBlendshapeChannel[] | null {
    return listed
      ? lines.map(({ channel, from, to }) => ({
          channel,
          weight: from * (1 - u) + to * u,
        }))
      : null;
  }

  // One name stands for both faces when they share it or one of them has none.
  if (
    near.preset === far.preset ||
    near.preset === "neutral" ||
    far.preset === "neutral"
  ) {
    const preset: IAutoMovieExpression["preset"] = near.preset === "neutral"
      ? far.preset
      : near.preset;
    return (u) => ({
      preset,
      intensity: near.intensity * (1 - u) + far.intensity * u,
      blendshapes: blend(u),
    });
  }
  return (u) => ({
    preset: far.preset,
    intensity: far.intensity * u,
    leaving: { preset: near.preset, intensity: near.intensity * (1 - u) },
    blendshapes: blend(u),
  });
}

interface IFace {
  readonly preset: IAutoMovieExpression["preset"];

  /** 0 for a neutral face, which has no strength. */
  readonly intensity: number;
  readonly stated: ReadonlyMap<Channel, number>;
}

function readFace(expression: IAutoMovieExpression | null): IFace {
  if (!expression)
    return { preset: "neutral", intensity: 0, stated: new Map() };
  const { preset, intensity, blendshapes } = expression;
  return {
    preset,
    intensity: preset === "neutral" ? 0 : intensity,
    stated: new Map(
      (blendshapes ?? []).map(({ channel, weight }) => [channel, weight]),
    ),
  };
}

/** The weight a face shows on a channel: the stated one, or what its preset gives. */
function weigh({ preset, intensity, stated }: IFace, channel: Channel): number {
  const own: number | undefined = stated.get(channel);
  if (own !== undefined) return own;
  const factor: number | undefined = Channels.EXPRESSION_PRESET_CHANNELS[preset]?.find(
    ([name]) => name === channel,
  )?.[1];
  return factor === undefined ? 0 : factor * intensity;
}
