import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftFrameSource,
} from "@automovie/interface";

import { sameFrame } from "./sameFrame";

/** Validate a present retained source without changing its meaning. */
export function validate(layer: IAutoMovieLoftChain.ILayer): void {
  const source: IAutoMovieLoftFrameSource.ISource | undefined =
    layer.frameSource;
  if (source === undefined) return;
  const derivatives: boolean =
    source.jet === null
      ? layer.frameSlopes === undefined && layer.frameCurvatures === undefined
      : sameFrame(layer.frameSlopes, source.jet.first) &&
        sameFrame(layer.frameCurvatures, source.jet.second);
  if (
    source.axis.jet === undefined ||
    source.station !== layer.y ||
    !sameFrame(layer.frame, source.frame) ||
    !derivatives
  )
    throw new Error(
      `Retained frame source at station ${layer.y} is missing or differs from its layer data`,
    );
}
