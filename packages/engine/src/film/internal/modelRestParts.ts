import {
  AutoMovieHumanoidBone,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineFilm } from "../AutoMovieEngineFilm";
import { AutoMovieEngineGeometry } from "../../geometry/AutoMovieEngineGeometry";
import { skeletonRestFrames } from "./skeletonRestFrames";

/*
 * Every part of a model realized once and placed at rest in model space: its
 * vertices and the triangles over them.
 *
 * Each vertex is placed the way the renderer places it: by its part's own
 * transform through placeTransformedPoint, then by the rest frame of the bone
 * the part rides, or left in model space when it rides none. This is the one
 * placement computeModelRestExtent measures and modelRestFaces reads faces
 * from, so a host's box and the faces it offers can never disagree. A trailing
 * partial `x, y, z` triple in a mesh is ignored. External asset bytes are not
 * opened, so an imported asset is read by its portable proxy geometry.
 *
 * Throws, through skeletonRestFrames, when the model's skeleton is malformed.
 */
export function modelRestParts(model: IAutoMovieModel): modelRestParts.IPart[] {
  const frames: ReadonlyMap<
    AutoMovieHumanoidBone,
    Pick<IAutoMovieTransform, "translation" | "rotation">
  > | null =
    model.skeleton === null ? null : skeletonRestFrames(model.skeleton);
  const parts: modelRestParts.IPart[] = [];
  for (const part of model.parts) {
    const mesh: IAutoMovieMesh = AutoMovieEngineGeometry.realizeGeometry(part.geometry).mesh;
    const local: IAutoMovieTransform | null = part.transform;
    const frame:
      | Pick<IAutoMovieTransform, "translation" | "rotation">
      | undefined =
      part.attachedBone === null ? undefined : frames?.get(part.attachedBone);
    const points: IAutoMovieVector3[] = [];
    for (let index: number = 0; index + 2 < mesh.positions.length; index += 3) {
      const point: IAutoMovieVector3 = {
        x: mesh.positions[index]!,
        y: mesh.positions[index + 1]!,
        z: mesh.positions[index + 2]!,
      };
      const placed: IAutoMovieVector3 =
        local === null ? point : AutoMovieEngineFilm.placeTransformedPoint(local, point);
      points.push(
        frame === undefined
          ? placed
          : AutoMovieEngineVector3.add(
              frame.translation,
              AutoMovieEngineQuaternion.rotateVector(frame.rotation, placed),
            ),
      );
    }
    parts.push({
      points,
      indices: mesh.indices,
      // A bone frame only rotates, so the part's own scale alone can mirror
      // it, and a mirrored part's authored winding faces inward.
      mirrored:
        local !== null && local.scale.x * local.scale.y * local.scale.z < 0,
    });
  }
  return parts;
}

/*
 * The records modelRestParts returns.
 */
export namespace modelRestParts {
  /*
   * One part placed at rest in model space.
   */
  export interface IPart {
    /*
     * The part's vertices in model metres, in mesh order.
     */
    points: IAutoMovieVector3[];

    /*
     * Triangle vertex indices into `points`, every three one triangle, or null
     * when the vertices are taken in order.
     */
    indices: readonly number[] | null;

    /*
     * Whether the part's own transform mirrors it, which reverses which side
     * of each triangle faces out.
     */
    mirrored: boolean;
  }
}
