import type { IAutoMovieSampledChannel } from "@automovie/interface";
import { IAutoMovieTransform } from "@automovie/interface";
import { UNIT_SCALE } from "./UNIT_SCALE";

/**
 * Assemble a node's baked world transform from sampled channels, or return
 * null until both translation and rotation have started.
 */
export function bakedTransformFromChannels(
  sampled: ReadonlyMap<string, IAutoMovieSampledChannel>,
  node: string,
): IAutoMovieTransform | null {
  const translation: number[] | undefined = sampled.get(
    `node:${node}:translation`,
  )?.value;
  const rotation: number[] | undefined = sampled.get(
    `node:${node}:rotation`,
  )?.value;
  if (translation === undefined || rotation === undefined) return null;
  const scale: number[] | undefined = sampled.get(`node:${node}:scale`)?.value;
  return {
    translation: { x: translation[0]!, y: translation[1]!, z: translation[2]! },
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
}
