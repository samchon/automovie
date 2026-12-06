import type { IAutoMovieLoftChain } from "@automovie/interface";

import { AutoMovieEngineLoftFrame } from "../../geometry/AutoMovieEngineLoftFrame";
import { AutoMovieEngineLoftJet } from "../../geometry/AutoMovieEngineLoftJet";
import { AutoMovieEngineLoftSection } from "../../geometry/AutoMovieEngineLoftSection";
import { AutoMovieEngineSeamStation } from "../../geometry/AutoMovieEngineSeamStation";

export function solidChainFramed(chain: IAutoMovieLoftChain): IAutoMovieLoftChain {
  if (AutoMovieEngineLoftJet.carries(chain)) return chain;
  const local: boolean = AutoMovieEngineLoftSection.regular(chain);
  const exact: boolean = chain.layers.every(
    (l: IAutoMovieLoftChain.ILayer): boolean =>
      l.frame === undefined && (local || l.curvatures !== undefined),
  );
  if (exact)
    return {
      ...chain,
      layers: chain.layers.map(
        (l: IAutoMovieLoftChain.ILayer): IAutoMovieLoftChain.ILayer => ({
          ...l,
          frame: AutoMovieEngineLoftFrame.horizontal(l.y),
          frameSlopes: { origin: [0, 1, 0], u: [0, 0, 0], v: [0, 0, 0] },
          frameCurvatures: { origin: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0] },
        }),
      ),
    };
  return AutoMovieEngineSeamStation.continuous({
    ...chain,
    layers: chain.layers.map(
      (l: IAutoMovieLoftChain.ILayer): IAutoMovieLoftChain.ILayer => ({
        ...l,
        frame: l.frame ?? AutoMovieEngineLoftFrame.horizontal(l.y),
      }),
    ),
  });
}
