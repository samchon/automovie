import {
  AutoMovieGeometryLoftFrame,
  AutoMovieGeometrySeamStationOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieCoreLoftJet } from "../../geometry/loft/AutoMovieCoreLoftJet";
import { AutoMovieCoreLoftSection } from "../../geometry/loft/AutoMovieCoreLoftSection";

const continueSeamStations = AutoMovieGeometrySeamStationOperations.continueSeamStations;

export function solidChainFramed(
  chain: IAutoMovieLoftChain,
): IAutoMovieResult<IAutoMovieLoftChain, IAutoMovieGeometryError, null> {
  if (AutoMovieCoreLoftJet.carries(chain))
    return { success: true, value: chain };
  const local: boolean = AutoMovieCoreLoftSection.regular(chain);
  const exact: boolean = chain.layers.every(
    (l: IAutoMovieLoftChain.ILayer): boolean =>
      l.frame === undefined && (local || l.curvatures !== undefined),
  );
  if (exact)
    return {
      success: true,
      value: {
        ...chain,
        layers: chain.layers.map(
          (l: IAutoMovieLoftChain.ILayer): IAutoMovieLoftChain.ILayer => ({
            ...l,
            frame: AutoMovieGeometryLoftFrame.horizontal(l.y),
            frameSlopes: { origin: [0, 1, 0], u: [0, 0, 0], v: [0, 0, 0] },
            frameCurvatures: { origin: [0, 0, 0], u: [0, 0, 0], v: [0, 0, 0] },
          }),
        ),
      },
    };
  return continueSeamStations(
    {
      ...chain,
      layers: chain.layers.map(
        (l: IAutoMovieLoftChain.ILayer): IAutoMovieLoftChain.ILayer => ({
          ...l,
          frame: l.frame ?? AutoMovieGeometryLoftFrame.horizontal(l.y),
        }),
      ),
    },
    [],
  );
}
