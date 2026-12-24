import {
  AutoMovieGeometryRenderInventoryOperations,
  AutoMovieGeometryText,
} from "@automovie/geometry";
import type {
  IAutoMovieRenderModelCost,
} from "@automovie/interface";

import type { IMeasureRenderGeometryBytesProps } from "./IMeasureRenderGeometryBytesProps";

const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;

/**
 * The render inventory's geometry memory phase: the resident buffer bytes of
 * every drawn model, added to the ground and simulated bytes the earlier phases
 * counted.
 *
 * Models are visited in id order, so the sum adds in one fixed order. A model
 * the population phase flattened into one buffer pads its attributes the way
 * the renderer does: mixing coloured and bare parts gives every vertex a
 * white-default RGB triple, and mixing relief-weighted and bare parts gives
 * every vertex a relief factor of one, each counted once per prototype in
 * 32-bit floats. Each model's bytes join its cost record and one
 * `geometryBytes` row.
 * Returns: The geometry bytes of the frame.
 */
export function measureRenderGeometryBytes(
  props: IMeasureRenderGeometryBytesProps,
): number {
  const { byId, costs, add }: typeof props = props;
  let geometryBytes: number = props.base;
  for (const id of [...props.drawnModels].sort(compareCodeUnits)) {
    const cost: IAutoMovieRenderModelCost = costs.get(id)!;
    if (props.flattenedModels.has(id)) {
      let coloredComponents: number = 0;
      let weightedVertices: number = 0;
      for (const part of byId.get(id)!.parts) {
        if (part.geometry.type !== "mesh") continue;
        const { mesh } = part.geometry;
        const buffers: AutoMovieGeometryRenderInventoryOperations.IPreparedMeshBuffers | undefined =
          AutoMovieGeometryRenderInventoryOperations.readPreparedMeshBuffers(
            mesh,
          );
        const colored: boolean = buffers?.colors !== undefined ||
          mesh.colors !== undefined;
        const weighted: boolean = buffers?.reliefWeights !== undefined ||
          mesh.reliefWeights !== undefined;
        if (!colored && !weighted) continue;
        const components: number = (buffers?.positions ??
          mesh.positions).length;
        if (colored) coloredComponents += components;
        if (weighted) weightedVertices += components / 3;
      }
      if (coloredComponents !== 0)
        cost.geometryBytes +=
          (cost.vertices * 3 -
          coloredComponents) * Float32Array.BYTES_PER_ELEMENT;
      if (weightedVertices !== 0)
        cost.geometryBytes +=
          (cost.vertices - weightedVertices) * Float32Array.BYTES_PER_ELEMENT;
    }
    geometryBytes += cost.geometryBytes;
    add(`model:${id}`, `models["${id}"]`, "geometryBytes", cost.geometryBytes);
  }
  return geometryBytes;
}
