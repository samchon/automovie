import type { IAutoMovieLoftChain, IAutoMovieLoftSectionFrame, IAutoMovieViewAxis, IAutoMovieViewAxisJet } from "@automovie/interface";

/**
 * Retain an analytic axis on every final loft layer, replacing respline jets.
 */
export function retain(
  chain: IAutoMovieLoftChain,
  axis: IAutoMovieViewAxis.IAxis,
): IAutoMovieLoftChain {
  if (axis.jet === undefined) return chain;
  const layers: IAutoMovieLoftChain.ILayer[] = [];
  for (const layer of chain.layers) {
    const jet: IAutoMovieViewAxisJet.IJet | null = axis.jet(layer.y);
    const frame: IAutoMovieLoftSectionFrame = jet?.value ?? axis.at(layer.y);

    const retained: IAutoMovieLoftChain.ILayer = {
      ...layer,
      frame,
      frameSource: {
        axis,
        station: layer.y,
        frame: copy(frame),
        jet:
          jet === null
            ? null
            : {
                value: copy(jet.value),
                first: copy(jet.first),
                second: copy(jet.second),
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

/** Copy a frame's numbers, so layer copies share no references. */
function copy(frame: IAutoMovieLoftSectionFrame): IAutoMovieLoftSectionFrame {
  return { origin: [...frame.origin], u: [...frame.u], v: [...frame.v] };
}
