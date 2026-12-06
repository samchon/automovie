import type {
  AutoMovieHumanoidBone,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { skeletonRestFrames } from "./skeletonRestFrames";
import { realizeGeometry } from "../primitive-meshing/realizeGeometry";
import { placeTransformedPoint } from "../film-shared/placeTransformedPoint";
import { add } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";

/**
 * Visit complete vertices in model part and mesh order.
 *
 * Apply the part transform, then apply its bone's rest frame if it rides one.
 * Rest extents and support faces share this placement. Imported assets use
 * their portable proxy geometry.
 *
 * If finishPart is supplied, read each part's triangle topology after its
 * vertices. A malformed skeleton throws through skeletonRestFrames.
 */
export function visitModelRestVertices(
  model: IAutoMovieModel,
  visit: (point: IAutoMovieVector3) => void,
  finishPart?: (indices: readonly number[] | null, mirrored: boolean) => void,
): void {
  const frames: ReadonlyMap<
    AutoMovieHumanoidBone,
    Pick<IAutoMovieTransform, "translation" | "rotation">
  > | null =
    model.skeleton === null ? null : skeletonRestFrames(model.skeleton);
  for (const part of model.parts) {
    const mesh: IAutoMovieMesh =
      realizeGeometry(part.geometry).mesh;
    const local: IAutoMovieTransform | null = part.transform;
    const frame:
      | Pick<IAutoMovieTransform, "translation" | "rotation">
      | undefined =
      part.attachedBone === null ? undefined : frames?.get(part.attachedBone);
    for (let index: number = 0; index + 2 < mesh.positions.length; index += 3) {
      const point: IAutoMovieVector3 = {
        x: mesh.positions[index]!,
        y: mesh.positions[index + 1]!,
        z: mesh.positions[index + 2]!,
      };
      const placed: IAutoMovieVector3 =
        local === null
          ? point
          : placeTransformedPoint(local, point);
      visit(
        frame === undefined
          ? placed
          : add(
              frame.translation,
              rotateVector(frame.rotation, placed),
            ),
      );
    }
    finishPart?.(
      mesh.indices,
      // A bone frame only rotates, so the part's own scale alone can mirror
      // it, and a mirrored part's authored winding faces inward.
      local !== null && local.scale.x * local.scale.y * local.scale.z < 0,
    );
  }
}
