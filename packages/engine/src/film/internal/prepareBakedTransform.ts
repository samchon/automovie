import type { IAutoMovieSampledChannel } from "@automovie/interface";
import { IAutoMovieTransform } from "@automovie/interface";
import { UNIT_SCALE } from "./UNIT_SCALE";

/**
 * Prepare the assembly of a node's baked world transform from a clip sequence's
 * sampled channels, read by place among its `keys`, or null until both
 * translation and rotation have started.
 */
export function prepareBakedTransform(
  keys: readonly string[],
  node: string,
): (
  sampled: readonly (IAutoMovieSampledChannel | undefined)[],
) => IAutoMovieTransform | null {
  const translationAt: number = keys.indexOf(`node:${node}:translation`);
  const rotationAt: number = keys.indexOf(`node:${node}:rotation`);
  const scaleAt: number = keys.indexOf(`node:${node}:scale`);
  return (
    sampled: readonly (IAutoMovieSampledChannel | undefined)[],
  ): IAutoMovieTransform | null => {
    const translation: number[] | undefined = sampled[translationAt]?.value;
    const rotation: number[] | undefined = sampled[rotationAt]?.value;
    if (translation === undefined || rotation === undefined) return null;
    const scale: number[] | undefined = sampled[scaleAt]?.value;
    return {
      translation: {
        x: translation[0]!,
        y: translation[1]!,
        z: translation[2]!,
      },
      rotation: {
        x: rotation[0]!,
        y: rotation[1]!,
        z: rotation[2]!,
        w: rotation[3]!,
      },
      scale:
        scale === undefined
          ? UNIT_SCALE
          : { x: scale[0]!, y: scale[1]!, z: scale[2]! },
    };
  };
}
