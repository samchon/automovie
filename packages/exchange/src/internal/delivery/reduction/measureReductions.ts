import type {
  IAutoMovieExportObservation,
  IAutoMovieFilmDeliveryCapture,
  IAutoMovieFilmDeliveryGeneration,
} from "@automovie/interface";

import type { IGltfNode } from "../gltf/IGltfNode";
import type { IReductionStudy } from "./IReductionStudy";
import { farthestPoint } from "./farthestPoint";
import { listWeightChanges } from "./listWeightChanges";
import { prepareReductionProbe } from "./prepareReductionProbe";

/**
 * Measure how far the reduced weights of the skins of one document move a vertex, at
 * every observed instant of the takes that play in it.
 *
 * @returns The worst displacement of each skin, in the order given. It is null where no
 *   take was given.
 */
export function measureReductions(
  influences: readonly Omit<IAutoMovieFilmDeliveryGeneration.IInfluence, "document">[],
  nodes: readonly IGltfNode[],
  takes: readonly IAutoMovieFilmDeliveryCapture.ITake[],
): (IAutoMovieExportObservation | null)[] {
  const studies: IReductionStudy[] = influences.map(
    (influence): IReductionStudy => ({
      joints: influence.joints,
      node: influence.node,
      positions: influence.positions,
      inverse: influence.inverse,
      targets: influence.targets,
      changes: listWeightChanges(influence),
      radius: farthestPoint(influence.positions),
      palette: new Float64Array(12 * influence.joints.length),
      worst: null,
    }),
  );
  const probe: ReturnType<typeof prepareReductionProbe> = prepareReductionProbe(
    nodes,
    studies,
  );
  for (const take of takes) probe(take);
  return studies.map(({ worst }): IAutoMovieExportObservation | null => worst);
}
