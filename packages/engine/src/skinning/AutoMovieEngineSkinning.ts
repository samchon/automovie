import {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMeshSkin,
  IAutoMovieVector3,
  IAutoMovieQuaternion,
} from "@automovie/interface";
import type {
  IAutoMoviePose,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieEngineResolve } from "../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";

/** Public pose-driven mesh deformation operations. */
export namespace AutoMovieEngineSkinning {
  /** Resolve pose-driven morph target weights for one pose. */
  export function resolveMorphTargetWeights(
    targets: readonly Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[],
    pose: IAutoMoviePose,
  ): Map<string, number> {
    const joints: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> = new Map(
      pose.joints.map(
        (
          joint: IAutoMovieJointPose,
        ): [AutoMovieHumanoidBone, IAutoMovieJointPose] => [joint.bone, joint],
      ),
    );
    const weights: Map<string, number> = new Map<string, number>();
    for (const target of targets) {
      if (target.driver === undefined || target.driver === null) continue;
      const angle: number =
        joints.get(target.driver.bone)?.[target.driver.axis] ?? 0;
      weights.set(target.name, AutoMovieEngineResolve.evaluateDrivenCurve(angle, target.driver.curve));
    }
    return weights;
  }

  /** Skin admitted mesh vertices from rest bones into the posed bones. */
  export function skinMesh(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
    posed: readonly IAutoMovieResolvedBone[],
    morphWeights?: ReadonlyMap<string, number>,
  ): number[] {
    const skin: IAutoMovieMeshSkin | null = mesh.skin;
    if (skin === null)
      throw new Error("skinAutoMovieMesh needs a mesh with a skin");
    const joints: IJointTransform[] = jointTransforms(skin.joints, rest, posed);
    const dual: boolean = skin.method === "dual-quaternion";
    const positions: number[] = morphedPositions(mesh, morphWeights);
    const vertexCount: number = positions.length / 3;
    const output: number[] = new Array<number>(positions.length);
    for (let v: number = 0; v < vertexCount; ++v) {
      const point: IAutoMovieVector3 = {
        x: positions[v * 3]!,
        y: positions[v * 3 + 1]!,
        z: positions[v * 3 + 2]!,
      };
      const moved: IAutoMovieVector3 = dual
        ? blendDualQuaternion(skin, joints, v, point)
        : blendLinear(skin, joints, v, point);
      output[v * 3] = moved.x;
      output[v * 3 + 1] = moved.y;
      output[v * 3 + 2] = moved.z;
    }
    return output;
  }

  /*
   * Rest positions displaced by the weighted morph targets the mesh carries.
   */
  function morphedPositions(
    mesh: IAutoMovieMesh,
    morphWeights: ReadonlyMap<string, number> | undefined,
  ): number[] {
    const positions: number[] = [...mesh.positions];
    if (morphWeights === undefined) return positions;
    for (const target of mesh.targets ?? ([] as IAutoMovieMeshMorphTarget[])) {
      const weight: number = morphWeights.get(target.name) ?? 0;
      if (weight === 0) continue;
      for (let i: number = 0; i < positions.length; ++i)
        positions[i] = positions[i]! + weight * target.positions[i]!;
    }
    return positions;
  }

  /*
   * One joint's rigid skinning transform and its unit dual quaternion.
   */
  interface IJointTransform {
    /*
     * Rotation of `P R^-1`.
     */
    rotation: IAutoMovieQuaternion;

    /*
     * Translation of `P R^-1`, metres.
     */
    translation: IAutoMovieVector3;

    /*
     * Dual part `0.5 (t, 0) q` of the transform's dual quaternion.
     */
    dual: IAutoMovieQuaternion;
  }

  /*
   * Map each skin joint to its rigid transform `P R^-1`, throwing for a joint
   * absent from either bone list.
   */
  function jointTransforms(
    joints: readonly AutoMovieHumanoidBone[],
    rest: readonly IAutoMovieResolvedBone[],
    posed: readonly IAutoMovieResolvedBone[],
  ): IJointTransform[] {
    const restByBone: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      new Map(
        rest.map(
          (
            b: IAutoMovieResolvedBone,
          ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [b.bone, b],
        ),
      );
    const posedByBone: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      new Map(
        posed.map(
          (
            b: IAutoMovieResolvedBone,
          ): [AutoMovieHumanoidBone, IAutoMovieResolvedBone] => [b.bone, b],
        ),
      );
    return joints.map((joint: AutoMovieHumanoidBone): IJointTransform => {
      const r: IAutoMovieResolvedBone | undefined = restByBone.get(joint);
      const p: IAutoMovieResolvedBone | undefined = posedByBone.get(joint);
      if (r === undefined || p === undefined)
        throw new Error(
          `skin joint "${joint}" is missing from the ${r === undefined ? "rest" : "posed"} bones`,
        );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        p.worldRotation,
        AutoMovieEngineQuaternion.inverse(r.worldRotation),
      );
      const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        r.worldPosition,
      );
      const translation: IAutoMovieVector3 = {
        x: p.worldPosition.x - turned.x,
        y: p.worldPosition.y - turned.y,
        z: p.worldPosition.z - turned.z,
      };
      const product: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        { x: translation.x, y: translation.y, z: translation.z, w: 0 },
        rotation,
      );
      return {
        rotation,
        translation,
        dual: {
          x: product.x / 2,
          y: product.y / 2,
          z: product.z / 2,
          w: product.w / 2,
        },
      };
    });
  }

  /*
   * Weighted matrix blend divided by the weight sum, as `THREE.SkinnedMesh` draws
   * after normalizing its weights.
   */
  function blendLinear(
    skin: IAutoMovieMeshSkin,
    joints: readonly IJointTransform[],
    vertex: number,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    let total: number = 0;
    for (let k: number = 0; k < 4; ++k) {
      const weight: number = skin.weights[vertex * 4 + k]!;
      if (weight === 0) continue;
      const joint: IJointTransform = joints[skin.boneIndices[vertex * 4 + k]!]!;
      const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        joint.rotation,
        point,
      );
      x += weight * (turned.x + joint.translation.x);
      y += weight * (turned.y + joint.translation.y);
      z += weight * (turned.z + joint.translation.z);
      total += weight;
    }
    return { x: x / total, y: y / total, z: z / total };
  }

  /*
   * Hemisphere-aligned weighted dual quaternion sum, normalized by its rotation
   * part and applied to one point.
   */
  function blendDualQuaternion(
    skin: IAutoMovieMeshSkin,
    joints: readonly IJointTransform[],
    vertex: number,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    let pivot: number = 0;
    for (let k: number = 1; k < 4; ++k)
      if (skin.weights[vertex * 4 + k]! > skin.weights[vertex * 4 + pivot]!)
        pivot = k;
    const reference: IAutoMovieQuaternion =
      joints[skin.boneIndices[vertex * 4 + pivot]!]!.rotation;
    const real: [number, number, number, number] = [0, 0, 0, 0];
    const dual: [number, number, number, number] = [0, 0, 0, 0];
    for (let k: number = 0; k < 4; ++k) {
      const weight: number = skin.weights[vertex * 4 + k]!;
      if (weight === 0) continue;
      const joint: IJointTransform = joints[skin.boneIndices[vertex * 4 + k]!]!;
      const q: IAutoMovieQuaternion = joint.rotation;
      const d: IAutoMovieQuaternion = joint.dual;
      const aligned: number =
        q.x * reference.x +
          q.y * reference.y +
          q.z * reference.z +
          q.w * reference.w <
        0
          ? -weight
          : weight;
      real[0] += aligned * q.x;
      real[1] += aligned * q.y;
      real[2] += aligned * q.z;
      real[3] += aligned * q.w;
      dual[0] += aligned * d.x;
      dual[1] += aligned * d.y;
      dual[2] += aligned * d.z;
      dual[3] += aligned * d.w;
    }
    const length: number = Math.hypot(real[0], real[1], real[2], real[3]);
    const [rx, ry, rz, rw]: number[] = real.map(
      (c: number): number => c / length,
    );
    const [dx, dy, dz, dw]: number[] = dual.map(
      (c: number): number => c / length,
    );
    const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      { x: rx!, y: ry!, z: rz!, w: rw! },
      point,
    );
    // translation = 2 * vector(d * conjugate(r)) = 2 (rw d - dw r + r x d)
    return {
      x: turned.x + 2 * (rw! * dx! - dw! * rx! + (ry! * dz! - rz! * dy!)),
      y: turned.y + 2 * (rw! * dy! - dw! * ry! + (rz! * dx! - rx! * dz!)),
      z: turned.z + 2 * (rw! * dz! - dw! * rz! + (rx! * dy! - ry! * dx!)),
    };
  }
}