import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IModelPlacement } from "../model-runtime/IModelPlacement";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { compose } from "../rigid-transforms/transform/compose";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import { prepareSurfaceGap } from "../surface-gap/prepareSurfaceGap";

/** The surfaces of a placed part in the axes of the model: its solids, and its picture where it has none. */
export function wrapSupport(placed: IModelPlacement): ISurfaceGapBody[] {
  return placed.forms.flatMap((form): ISurfaceGapBody[] => {
    const frame: IAutoMovieTransform = compose(placed.frame, form.frame);
    const transform: IAutoMovieRigidTransform = { position: frame.translation, rotation: frame.rotation };
    if (form.solid)
      return bodies(prepareSurfaceGap({ ...form.solid, transform }).value);
    const { mesh } = realizeGeometry(form.geometry);
    return bodies(prepareSurfaceGap({
      kind: "mesh", id: placed.element.id, material: "", transform,
      positions: Float64Array.from(mesh.positions),
      indices: Uint32Array.from(triangleIndicesOf(mesh, placed.element.id)), closed: true,
    }).value);
  });

  function bodies(body: ISurfaceGapBody | null): ISurfaceGapBody[] {
    return body === null ? [] : [body];
  }
}
