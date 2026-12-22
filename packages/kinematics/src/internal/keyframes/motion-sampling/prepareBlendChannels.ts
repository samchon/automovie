import type {
  AutoMovieFacialControlChannel,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
} from "@automovie/interface";

import type { IBlendedChannel } from "./IBlendedChannel";

/**
 * Bind each blendshape name once per entry in first-seen order.
 *
 * As in Three.js Mesh.updateMorphTargets and PropertyBinding.bind, resolve
 * names before sampling. Here a missing side has zero weight. The last near
 * weight wins and all far weights contribute in their authored order.
 *
 * @see https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/objects/Mesh.js
 * @see https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/animation/PropertyBinding.js
 */
export function prepareBlendChannels(
  a: IAutoMovieExpression,
  b: IAutoMovieExpression,
): (u: number) => IAutoMovieBlendshapeChannel[] | null {
  const near: IAutoMovieExpression["blendshapes"] = a.blendshapes;
  const far: IAutoMovieExpression["blendshapes"] = b.blendshapes;
  if (near === null && far === null) return (): null => null;
  const bindings: Map<AutoMovieFacialControlChannel, IBlendedChannel> = new Map();
  for (const { channel, weight } of near ?? [])
    bindings.set(channel, { channel, from: weight, to: null, duplicates: null });
  for (const { channel, weight } of far ?? []) {
    const bound: IBlendedChannel | undefined = bindings.get(channel);
    if (bound === undefined)
      bindings.set(channel, { channel, from: 0, to: weight, duplicates: null });
    else if (bound.to === null) bound.to = weight;
    else if (bound.duplicates === null) bound.duplicates = [weight];
    else bound.duplicates.push(weight);
  }
  const blended: IBlendedChannel[] = Array.from(bindings.values());
  return (u: number): IAutoMovieBlendshapeChannel[] => {
    const remaining: number = 1 - u;
    return blended.map(
      (entry: IBlendedChannel): IAutoMovieBlendshapeChannel => {
        let weight: number = entry.from * remaining;
        if (entry.to !== null) weight += entry.to * u;
        if (entry.duplicates !== null)
          for (const each of entry.duplicates) weight += each * u;
        return { channel: entry.channel, weight };
      },
    );
  };
}
