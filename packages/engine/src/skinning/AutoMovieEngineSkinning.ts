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
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { indexResolvedBones } from "../kinematics/internal/indexResolvedBones";
import { AutoMovieEngineResolve } from "../resolve/AutoMovieEngineResolve";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";

/** Public pose-driven mesh deformation operations. */
export namespace AutoMovieEngineSkinning {
  /**
   * Prepare pose-driven morph target weights, each at its target's place;
   * absent where the target has no driver.
   */
  export function prepareMorphTargetWeights(
    targets: readonly Pick<IAutoMovieMeshMorphTarget, "name" | "driver">[],
  ): (pose: IAutoMoviePose) => (number | undefined)[] {
    const weights: ((
      joints: readonly (IAutoMovieJointPose | undefined)[],
    ) => number | undefined)[] = targets.map(
      ({
        driver,
      }: Pick<IAutoMovieMeshMorphTarget, "name" | "driver">): ((
        joints: readonly (IAutoMovieJointPose | undefined)[],
      ) => number | undefined) => {
        if (driver === undefined || driver === null)
          return (): undefined => undefined;
        const bone: number = AutoMovieEngineBoneIndex[driver.bone];
        const weight = AutoMovieEngineResolve.prepareEvaluateDrivenCurve(driver.curve);
        return (joints: readonly (IAutoMovieJointPose | undefined)[]): number =>
          weight(joints[bone]?.[driver.axis] ?? 0);
      },
    );
    return (pose: IAutoMoviePose): (number | undefined)[] => {
      const joints: (IAutoMovieJointPose | undefined)[] = [];
      for (const joint of pose.joints)
        joints[AutoMovieEngineBoneIndex[joint.bone]] = joint;
      return weights.map(
        (
          weight: (
            joints: readonly (IAutoMovieJointPose | undefined)[],
          ) => number | undefined,
        ): number | undefined => weight(joints),
      );
    };
  }

  /**
   * Prepare admitted mesh vertices and their rest bones for the skin of posed
   * bones.
   */
  export function prepareSkinMesh(
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
  ): (
    posed: readonly IAutoMovieResolvedBone[],
    morphWeights?: readonly (number | undefined)[],
  ) => number[] {
    const skin: IAutoMovieMeshSkin | null = mesh.skin;
    if (skin === null)
      throw new Error("skinAutoMovieMesh needs a mesh with a skin");
    const transforms: (
      posed: readonly IAutoMovieResolvedBone[],
    ) => IJointTransform[] = prepareJointTransforms(skin.joints, rest);
    const vertices: readonly (readonly IInfluence[])[] =
      prepareInfluences(skin);
    const blend: IVertexBlend =
      skin.method === "dual-quaternion"
        ? prepareBlendDualQuaternion(vertices)
        : prepareBlendLinear(vertices);
    const morphed: (
      morphWeights: readonly (number | undefined)[] | undefined,
    ) => readonly number[] = prepareMorphedPositions(mesh);
    return (
      posed: readonly IAutoMovieResolvedBone[],
      morphWeights?: readonly (number | undefined)[],
    ): number[] => {
      const joints: IJointTransform[] = transforms(posed);
      const positions: readonly number[] = morphed(morphWeights);
      const vertexCount: number = positions.length / 3;
      const output: number[] = new Array<number>(positions.length);
      for (let v: number = 0; v < vertexCount; ++v) {
        const moved: IAutoMovieVector3 = blend(joints, v, {
          x: positions[v * 3]!,
          y: positions[v * 3 + 1]!,
          z: positions[v * 3 + 2]!,
        });
        output[v * 3] = moved.x;
        output[v * 3 + 1] = moved.y;
        output[v * 3 + 2] = moved.z;
      }
      return output;
    };
  }

  /*
   * A point of the mesh moved by the joints its vertex is bound to.
   */
  type IVertexBlend = (
    joints: readonly IJointTransform[],
    vertex: number,
    point: IAutoMovieVector3,
  ) => IAutoMovieVector3;

  /*
   * Prepare rest positions for their displacement by the mesh's morph targets,
   * each by the weight at its place.
   */
  function prepareMorphedPositions(
    mesh: IAutoMovieMesh,
  ): (
    morphWeights: readonly (number | undefined)[] | undefined,
  ) => readonly number[] {
    return (
      morphWeights: readonly (number | undefined)[] | undefined,
    ): readonly number[] => {
      const positions: number[] = [...mesh.positions];
      if (morphWeights === undefined) return positions;
      (mesh.targets ?? []).forEach(
        (target: IAutoMovieMeshMorphTarget, at: number): void => {
          const weight: number = morphWeights[at] ?? 0;
          if (weight === 0) return;
          for (let i: number = 0; i < positions.length; ++i)
            positions[i] = positions[i]! + weight * target.positions[i]!;
        },
      );
      return positions;
    };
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
   * Prepare the map of each skin joint to its rigid transform `P R^-1`, the
   * reader throwing for a joint absent from either bone list.
   */
  function prepareJointTransforms(
    joints: readonly AutoMovieHumanoidBone[],
    rest: readonly IAutoMovieResolvedBone[],
  ): (posed: readonly IAutoMovieResolvedBone[]) => IJointTransform[] {
    const restBones: IAutoMovieResolvedBones = indexResolvedBones(rest);
    const bound: IBoundJoint[] = joints.map(
      (joint: AutoMovieHumanoidBone): IBoundJoint => {
        const bone: number = AutoMovieEngineBoneIndex[joint];
        const r: IAutoMovieResolvedBone | undefined = restBones[bone];
        return {
          joint,
          bone,
          rest:
            r === undefined
              ? null
              : {
                  position: r.worldPosition,
                  inverse: AutoMovieEngineQuaternion.inverse(r.worldRotation),
                },
        };
      },
    );
    return (posed: readonly IAutoMovieResolvedBone[]): IJointTransform[] => {
      const posedBones: IAutoMovieResolvedBones = indexResolvedBones(posed);
      return bound.map(({ joint, bone, rest }: IBoundJoint): IJointTransform => {
        const p: IAutoMovieResolvedBone | undefined = posedBones[bone];
        if (rest === null || p === undefined)
          throw new Error(
            `skin joint "${joint}" is missing from the ${rest === null ? "rest" : "posed"} bones`,
          );
        const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
          p.worldRotation,
          rest.inverse,
        );
        const turned: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          rotation,
          rest.position,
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
    };
  }

  /*
   * A skin joint with its bone's index and its rest.
   */
  interface IBoundJoint {
    /*
     * The bone's name.
     */
    joint: AutoMovieHumanoidBone;

    /*
     * The bone's index.
     */
    bone: number;

    /*
     * Its rest position and the inverse of its rest rotation; null where the rest
     * bones have no such bone.
     */
    rest: { position: IAutoMovieVector3; inverse: IAutoMovieQuaternion } | null;
  }

  /*
   * One joint's pull on a vertex.
   */
  interface IInfluence {
    /*
     * The joint's index in the skin's joint list.
     */
    joint: number;

    /*
     * Its weight; 0 where the vertex is not bound to it.
     */
    weight: number;
  }

  /*
   * The four influences of each vertex, read once from the skin's index-aligned
   * bone indices and weights.
   */
  function prepareInfluences(
    skin: IAutoMovieMeshSkin,
  ): readonly (readonly IInfluence[])[] {
    const vertices: IInfluence[][] = [];
    for (
      let vertex: number = 0;
      vertex * 4 < skin.boneIndices.length;
      ++vertex
    ) {
      const influences: IInfluence[] = [];
      for (let k: number = 0; k < 4; ++k)
        influences.push({
          joint: skin.boneIndices[vertex * 4 + k]!,
          weight: skin.weights[vertex * 4 + k]!,
        });
      vertices.push(influences);
    }
    return vertices;
  }

  /*
   * Prepare the weighted matrix blend divided by the weight sum, as
   * `THREE.SkinnedMesh` draws after normalizing its weights.
   */
  function prepareBlendLinear(
    vertices: readonly (readonly IInfluence[])[],
  ): IVertexBlend {
    return (
      joints: readonly IJointTransform[],
      vertex: number,
      point: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      let total: number = 0;
      for (const { joint: index, weight } of vertices[vertex]!) {
        if (weight === 0) continue;
        const joint: IJointTransform = joints[index]!;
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
    };
  }

  /*
   * Prepare the hemisphere-aligned weighted dual quaternion sum, normalized by
   * its rotation part and applied to one point.
   */
  function prepareBlendDualQuaternion(
    vertices: readonly (readonly IInfluence[])[],
  ): IVertexBlend {
    // The joint of each vertex's greatest weight.
    const pivoted: readonly {
      influences: readonly IInfluence[];
      pivot: number;
    }[] = vertices.map(
      (
        influences: readonly IInfluence[],
      ): { influences: readonly IInfluence[]; pivot: number } => {
        let pivot: number = 0;
        for (let k: number = 1; k < 4; ++k)
          if (influences[k]!.weight > influences[pivot]!.weight) pivot = k;
        return { influences, pivot: influences[pivot]!.joint };
      },
    );
    return (
      joints: readonly IJointTransform[],
      vertex: number,
      point: IAutoMovieVector3,
    ): IAutoMovieVector3 => {
      const { influences, pivot } = pivoted[vertex]!;
      const reference: IAutoMovieQuaternion = joints[pivot]!.rotation;
      const real: [number, number, number, number] = [0, 0, 0, 0];
      const dual: [number, number, number, number] = [0, 0, 0, 0];
      for (const { joint: index, weight } of influences) {
        if (weight === 0) continue;
        const joint: IJointTransform = joints[index]!;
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
    };
  }
}
