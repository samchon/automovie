import type { IAutoMovieRenderDrawable } from "@automovie/interface";

import { FRAME_DRAWABLE_GAPS } from "./FRAME_DRAWABLE_GAPS";
import type { IFrameDrawable } from "./IFrameDrawable";

/** Take what the maker of a drawable states. */
export function measureDrawable(
  { id, kind, nodes, materials, cost }: IAutoMovieRenderDrawable,
): IFrameDrawable.IMeasure {
  return {
    costs: {
      nodes: nodes.length,
      ...(cost === null ? {} : {
        triangles: cost.triangles, vertices: cost.vertices, drawCalls: cost.drawCalls,
        instanceSlots: cost.instanceSlots, geometryBytes: cost.geometryBytes,
      }),
    },
    materials: materials.map((material: string): IFrameDrawable.IMaterial =>
      ({ material, owner: id, cited: `${kind} "${id}"` })),
    gap: cost === null ? { law: FRAME_DRAWABLE_GAPS.cost, subject: id } : null,
  };
}
