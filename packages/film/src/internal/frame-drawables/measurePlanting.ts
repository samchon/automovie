import {
  AutoMovieGeometryPlantingGrowthOperations,
  AutoMovieGeometryUvBytes,
} from "@automovie/geometry";
import type {
  IAutoMoviePlantingBudget,
  IAutoMovieRenderPlanting,
  IAutoMovieRenderPrototypeCost,
} from "@automovie/interface";

import { FRAME_DRAWABLE_GAPS } from "./FRAME_DRAWABLE_GAPS";
import type { IFrameDrawable } from "./IFrameDrawable";
import { meshBytes } from "./meshBytes";

/**
 * Measure a bed: one mesh of a plant's wood and one of its leaves, each drawn
 * once for each member. The buffers of a mesh are uploaded once.
 *
 * How finely a plant is drawn is a choice of the caller. Without the counts of
 * a mesh, the metrics of the geometry stay unmeasured.
 */
export function measurePlanting(
  owner: string,
  planting: IAutoMovieRenderPlanting,
): IFrameDrawable.IMeasure {
  const { cluster, domain } = planting;
  const { members, worstCaseLeaves }: IAutoMoviePlantingBudget =
    AutoMovieGeometryPlantingGrowthOperations.plantingBudget({
      domain,
      cluster,
    });
  const batches: IBatch[] = [
    { part: "wood", instances: members, material: planting.branchMaterial, cost: planting.wood },
    { part: "leaves", instances: worstCaseLeaves === 0 ? 0 : members, material: planting.leafMaterial,
      cost: planting.leaves },
  ].filter(({ instances }): boolean => instances !== 0);

  let triangles: number = 0;
  let vertices: number = 0;
  let geometryBytes: number = 0;
  let stated: boolean = true;
  for (const { cost, instances } of batches) {
    if (cost === null) {
      stated = false;
      continue;
    }
    triangles += instances * cost.triangles;
    vertices += instances * cost.vertices;
    geometryBytes +=
      meshBytes(cost.vertices, cost.triangles, AutoMovieGeometryUvBytes);
  }
  return {
    costs: {
      drawCalls: batches.length,
      instanceSlots: batches.reduce(
        (sum: number, { instances }): number => sum + instances,
        0,
      ),
      nodes: 1,
      ...(stated ? { triangles, vertices, geometryBytes } : {}),
    },
    materials: batches.map(
      ({ part, material }): IFrameDrawable.IMaterial => ({
        material,
        owner: `${owner}/${part}`,
        cited: `planting "${cluster.id}" ${part}`,
      }),
    ),
    gap: stated
      ? null
      : { law: FRAME_DRAWABLE_GAPS.prototype, subject: cluster.id },
  };
}

interface IBatch {
  readonly part: string;
  readonly instances: number;
  readonly material: string | null;
  readonly cost: IAutoMovieRenderPrototypeCost | null;
}
