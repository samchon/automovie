import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import { linkPlace } from "../rig-pose/linkPlace";
import { linkTurn } from "../rig-pose/linkTurn";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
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
  let boneFrames: ReadonlyMap<string, IAutoMovieTransform> | undefined;
  const boneFrame = (bone: string): IAutoMovieTransform | undefined => {
    if (!child.scene.rig) return undefined;
    if (boneFrames === undefined) {
      const frames: Map<string, IAutoMovieTransform> = new Map();
      try {
        const posed = prepareRigPoser(child.scene.rig);
        posed.rig.links.forEach(({ id }, idx) => {
          frames.set(
            id,
            of(linkPlace(posed.rest.frames, idx), linkTurn(posed.rest.frames, idx)),
          );
        });
      } catch {
        // Malformed child rigs are reported by rig validation; fall back to local frames.
      }
      boneFrames = frames;
    }
    return boneFrames.get(bone);
  };
  return child.model.parts.map((part: IAutoMovieModelPart, index): IModelForm => {
    const geometry = child.layoutGeometry?.get(index) ?? part.geometry;
    if (
      (part.attachedBone !== null ||
        (geometry.type === "mesh" && geometry.mesh.skin && !geometry.mesh.skin.binds)) &&
      !child.scene.rig
    )
      tell(`Nested part ${part.id} requires its own skinning rig`);
    const localTransform: IAutoMovieTransform = part.transform ?? identity();
    const carrier: IAutoMovieTransform | undefined =
      part.attachedBone !== null ? boneFrame(part.attachedBone) : undefined;
    const frame: IAutoMovieTransform = carrier
      ? compose(carrier, localTransform)
      : localTransform;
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
