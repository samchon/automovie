import {
  IAutoMovieGait,
  IAutoMovieModelPart,
  IAutoMovieVector3,
  type IAutoMovieModel,
  type IAutoMovieModelPartPoints,
  type IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../geometry/AutoMovieEngineGeometry";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineMatrix4 } from "../math/AutoMovieEngineMatrix4";

/** Reads the motion repertoire and rest-frame geometry of an admitted model. */
export namespace AutoMovieEngineModel {
  /**
   * The gaits one runtime model can perform, in declaration order.
   *
   * The first profile declaring any gaits owns the repertoire, so the viewer's
   * bake and the formation-motion validator agree. Returns that profile's own
   * array, which callers must not mutate, or an empty array.
   */
  export function gaits(
    model: Pick<IAutoMovieModel, "profiles">,
  ): readonly IAutoMovieGait[] {
    for (const profile of model.profiles ?? []) {
      const gaits: readonly IAutoMovieGait[] = profile.gaits ?? [];
      if (gaits.length !== 0) return gaits;
    }
    return [];
  }

  /**
   * Column-major matrix carrying each part into the model frame.
   *
   * The part's own transform applies first, then the world rest placement of a
   * bone the rest pose resolves. `null` marks a part with neither, so its
   * coordinates stay bit-exact. The rest pose is resolved at most once, and
   * only when a part is attached.
   */
  export function partMatrices(
    model: IAutoMovieModel,
  ): Map<IAutoMovieModelPart, number[] | null> {
    // Resolved on the first attached part, so a model without one never pays.
    let bones: IAutoMovieResolvedBone[] | null = null;
    const matrices: Map<IAutoMovieModelPart, number[] | null> = new Map();
    for (const part of model.parts) {
      let matrix: number[] | null =
        part.transform === null
          ? null
          : AutoMovieEngineMatrix4.compose(
              part.transform.translation,
              part.transform.rotation,
              part.transform.scale,
            );
      if (part.attachedBone !== null && model.skeleton !== null && bones === null)
        bones = AutoMovieEngineKinematics.prepareResolvePose(model.skeleton)({
          skeleton: model.skeleton.id,
          root: null,
          joints: [],
        });
      const bone: IAutoMovieResolvedBone | undefined =
        part.attachedBone === null || bones === null
          ? undefined
          : bones.find(
              (candidate: IAutoMovieResolvedBone): boolean =>
                candidate.bone === part.attachedBone,
            );
      if (bone !== undefined)
        matrix = AutoMovieEngineMatrix4.multiply(
          AutoMovieEngineMatrix4.compose(bone.worldPosition, bone.worldRotation, {
            x: 1,
            y: 1,
            z: 1,
          }),
          matrix ?? AutoMovieEngineMatrix4.identity(),
        );
      matrices.set(part, matrix);
    }
    return matrices;
  }

  /**
   * Every vertex of every part of one model, placed in the model frame.
   *
   * Primitive parts are tessellated by the engine kernel. Each vertex takes the
   * part's own transform, then the world rest placement of its resolved bone. A
   * trailing partial triple is ignored. `parts` is keyed by the part objects in
   * part order, and `all` concatenates them.
   */
  export function partPoints(
    model: IAutoMovieModel,
  ): IAutoMovieModelPartPoints.IResult {
    const matrices: Map<IAutoMovieModelPart, number[] | null> =
      partMatrices(model);
    const parts: Map<IAutoMovieModelPart, IAutoMovieVector3[]> = new Map();
    const all: IAutoMovieVector3[] = [];
    const identity: number[] = AutoMovieEngineMatrix4.identity();
    for (const part of model.parts) {
      const positions: readonly number[] = AutoMovieEngineGeometry.realizeGeometry(
        part.geometry,
      )
        .mesh.positions;
      const matrix: number[] = matrices.get(part) ?? identity;
      const points: IAutoMovieVector3[] = [];
      for (let index: number = 0; index + 2 < positions.length; index += 3) {
        const point: IAutoMovieVector3 = AutoMovieEngineMatrix4.transformPoint(
          matrix,
          {
            x: positions[index]!,
            y: positions[index + 1]!,
            z: positions[index + 2]!,
          },
        );
        points.push(point);
        all.push(point);
      }
      parts.set(part, points);
    }
    return { parts, all };
  }
}
