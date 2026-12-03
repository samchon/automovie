import {
  AutoMovieHumanoidBone,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineBeat } from "../AutoMovieEngineBeat";
import { AutoMovieEngineGeometry } from "../../geometry/AutoMovieEngineGeometry";
import { skeletonRestFrames } from "./skeletonRestFrames";

/*
 * Materialize the placed vertices and triangle topology of each rest part.
 */
export function modelRestParts(model: IAutoMovieModel): modelRestParts.IPart[] {
  const parts: modelRestParts.IPart[] = [];
  let points: IAutoMovieVector3[] = [];
  visitModelRestVertices(
    model,
    (point: IAutoMovieVector3): void => {
      points.push(point);
    },
    (indices: readonly number[] | null, mirrored: boolean): void => {
      parts.push({ points, indices, mirrored });
      points = [];
    },
  );
  return parts;
}

/*
 * Visit every complete vertex in model part and mesh order. When requested,
 * deliver the part's triangle topology after visiting its vertices.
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
    const mesh: IAutoMovieMesh = AutoMovieEngineGeometry.realizeGeometry(part.geometry).mesh;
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
        local === null ? point : AutoMovieEngineBeat.placeTransformedPoint(local, point);
      visit(
        frame === undefined
          ? placed
          : AutoMovieEngineVector3.add(
              frame.translation,
              AutoMovieEngineQuaternion.rotateVector(frame.rotation, placed),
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
