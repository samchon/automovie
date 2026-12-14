import type { IAutoMovieLoftChain } from "@automovie/interface";

/** Whether a layer has both a frame and first frame derivatives. */
export function isFramedLoftLayer(layer: IAutoMovieLoftChain.ILayer): boolean {
  return layer.frame !== undefined && layer.frameSlopes !== undefined;
}
