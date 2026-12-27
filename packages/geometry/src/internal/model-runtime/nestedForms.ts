import type { IAutoMovieModelPart } from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import { identity } from "../rigid-transforms/transform";
import type { IModelRecord } from "./IModelRecord";

/**
 * Preserve the child's rest geometry. Its mass properties are already resolved separately.
 * An envelope is only measured at rest, so its lines and fractures do not matter. In any
 * other child they are told, and stay as they lie at rest.
 */
export function nestedForms(
  child: IModelRecord,
  envelope: true | undefined,
  tell: (reason: string) => void,
): IModelForm[] {
  if (!child.model.parts.length)
    throw new RangeError("An assembly requires at least one member that can be drawn");
  if (!envelope && (child.model.spans.length || child.model.fractures.length))
    tell("An assembly requires rigid members without independent lines or fractures");
  return child.model.parts.map((part: IAutoMovieModelPart, index): IModelForm => {
    const geometry = child.layoutGeometry?.get(index) ?? part.geometry;
    if (
      part.attachedBone || (geometry.type === "mesh" && geometry.mesh.skin)
    )
      throw new RangeError(`Nested part ${part.id} requires its own skinning rig`);
    const frame = part.transform ?? identity();
    const cell = child.model.cells.get(part.id);
    if (
      !cell && geometry.type === "primitive" && geometry.shape.type !== "plane"
    )
      // Reconstruct the physical data without marking an undrawn primitive as a replacement.
      return { ...primitiveForm(geometry.shape, frame), geometry };
    const local = identity();
    const solid = Object.hasOwn(child.solids, part.id) ? child.solids[part.id] : undefined;
    const stem = Object.hasOwn(child.model.stems, part.id) ? child.model.stems[part.id] : undefined;
    return { frame, geometry, ...(cell && { cell }), ...(stem && { stem }),
      ...(cell && solid?.length === 1 && { solid: { ...solid[0]!, transform: {
        position: local.translation, rotation: local.rotation,
      } } }),
      volume: cell?.volume ?? 0, centroid: cell?.centroid ?? local.translation,
      unit: cell?.unit ?? local.translation, inertiaRotation: cell?.inertiaRotation ?? local.rotation };
  });
}
