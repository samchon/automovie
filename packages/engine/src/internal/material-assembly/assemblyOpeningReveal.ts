import type {
  IAutoMovieAssemblyOpeningReveal,
  IAutoMovieAssemblyReveal,
  IAutoMovieResolvedLayer,
} from "@automovie/interface";

import { positive } from "../geometry-admission/positive";

export function assemblyOpeningReveal(
  props: IAutoMovieAssemblyOpeningReveal.IProps,
): IAutoMovieAssemblyReveal {
  positive(props.width, "opening width");
  positive(props.height, "opening height");
  const layers: readonly IAutoMovieResolvedLayer[] = props.resolved.layers;
  let lead: number = 0;
  let first: number = 0;
  while (lead < layers.length && layers[lead]!.wrapsOpening) {
    first += layers[lead]!.thickness;
    lead += 1;
  }
  let tail: number = 0;
  while (
    tail < layers.length - lead &&
    layers[layers.length - 1 - tail]!.wrapsOpening
  )
    tail += 1;
  let last: number = 0;
  for (let index: number = layers.length - tail; index < layers.length; ++index)
    last += layers[index]!.thickness;
  const inset: number = first + last;
  const width: number = props.width - 2 * inset;
  const height: number = props.height - 2 * inset;
  if (width <= 0 || height <= 0)
    throw new Error(
      `material assembly "${props.resolved.id}" lines ${inset} m on each side, which leaves no usable opening in ${props.width} x ${props.height} m`,
    );
  return {
    width,
    height,
    inset,
    first,
    last,
    bare: props.resolved.total - first - last,
    layers: [
      ...layers.slice(0, lead),
      ...layers.slice(layers.length - tail),
    ].map((layer: IAutoMovieResolvedLayer): string => layer.id),
  };
}
