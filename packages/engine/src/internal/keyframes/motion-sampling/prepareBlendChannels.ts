import type {
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
} from "@automovie/interface";

import type { IBlendedChannel } from "./IBlendedChannel";

/**
 * Prepare the blendshape channels between two expressions by the segment's
 * share, a channel left out of one side counting as zero there.
 */
export function prepareBlendChannels(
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
