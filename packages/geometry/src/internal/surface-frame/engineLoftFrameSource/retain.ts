
import { copyFrame } from "./copyFrame";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionFrame } from "../../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxis } from "../../../geometry/loft/IAutoMovieViewAxis";
import type { IAutoMovieViewAxisJet } from "../../../geometry/loft/IAutoMovieViewAxisJet";

/**
 * Retain an analytic axis on every final loft layer, replacing respline jets.
 */
export function retain(
  chain: IAutoMovieLoftChain,
  axis: IAutoMovieViewAxis.IAxis,
  precomputed?: ReadonlyMap<number, IAutoMovieViewAxisJet.IJet | null>,
): IAutoMovieLoftChain {
  if (axis.jet === undefined) return chain;
  const layers: IAutoMovieLoftChain.ILayer[] = [];
  for (const layer of chain.layers) {
    const jet: IAutoMovieViewAxisJet.IJet | null =
      precomputed !== undefined && precomputed.has(layer.y)
        ? precomputed.get(layer.y)!
        : axis.jet(layer.y);
    const frame: IAutoMovieLoftSectionFrame = jet?.value ?? axis.at(layer.y);

    const retained: IAutoMovieLoftChain.ILayer = {
      ...layer,
      frame,
      frameSource: {
        axis,
        station: layer.y,
        frame: copyFrame(frame),
        jet:
          jet === null
            ? null
            : {
                value: copyFrame(jet.value),
                first: copyFrame(jet.first),
                second: copyFrame(jet.second),
              },
      },
    };
    if (jet === null) {
      delete retained.frameSlopes;
      delete retained.frameCurvatures;
    } else {
      retained.frameSlopes = jet.first;
      retained.frameCurvatures = jet.second;
    }
    layers.push(retained);
  }
  return { ...chain, layers };
}
