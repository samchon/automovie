import type {
  AutoMovieHumanoidBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieJointAxes,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareHelperLocals } from "../helper-joints/prepareHelperLocals";
import type { IJointTransform } from "./IJointTransform";
import { prepareJointTransforms } from "./prepareJointTransforms";

/**
 * Prepare the reader of skinning's linear part at chosen vertices: the 3 x 3
 * matrix that carries a rest-space displacement of a vertex, such as a morph
 * target's, to its posed displacement, as `prepareSkinMeshInto` skins it.
 *
 * Skinning is affine in the rest position for fixed weights, so the matrix is
 * exact: linear skinning's is the weighted mean of each influence's rotation
 * times its bind-space scale, and dual-quaternion skinning's is the blended
 * rotation times the weighted mean of the influences' scales.
 *
 * @returns The reader writing nine row-major entries per listed vertex into
 *   `out`.
 */
export function prepareSkinJacobians(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
): (
  posed: readonly IAutoMovieResolvedBone[],
  vertices: ArrayLike<number>,
  out: Float64Array,
  helperPoses?: readonly IAutoMovieHelperPose[],
) => Float64Array {
  const skin: IAutoMovieMeshSkin | null = mesh.skin;
  if (skin === null)
    throw new Error("Skin Jacobians need a mesh with a skin.");
  const transforms = prepareJointTransforms(
    skin.joints,
    rest,
    skin.rollHelpers,
    helpers,
  );
  const locals: (
    pose: { helpers?: IAutoMovieHelperPose[] },
    posed?: readonly IAutoMovieResolvedBone[],
  ) => readonly Pick<IAutoMovieTransform, "translation" | "rotation" | "scale">[] =
    prepareHelperLocals(helpers ?? [], rest, jointAxes);
  const boneIndices: Int32Array = Int32Array.from(skin.boneIndices);
  const weights: Float64Array = Float64Array.from(skin.weights);
  const dualQuaternion: boolean = skin.method === "dual-quaternion";
  const helperPose: { helpers?: IAutoMovieHelperPose[] } = {};
  const rotation: Float64Array = new Float64Array(9);
  const scale: Float64Array = new Float64Array(9);

  return (
    posed: readonly IAutoMovieResolvedBone[],
    vertices: ArrayLike<number>,
    out: Float64Array,
    helperPoses?: readonly IAutoMovieHelperPose[],
  ): Float64Array => {
    if (out.length < 9 * vertices.length)
      throw new RangeError("Skin Jacobians need nine entries per vertex.");
    helperPose.helpers = helperPoses as IAutoMovieHelperPose[] | undefined;
    const joints: readonly IJointTransform[] = transforms(
      posed,
      locals(helperPose, posed),
    );
    for (let at: number = 0; at < vertices.length; ++at) {
      const v: number = vertices[at]!;
      const base: number = 9 * at;
      let total: number = 0;
      for (let k: number = 0; k < 4; ++k) total += weights[4 * v + k]!;
      if (!dualQuaternion) {
        out.fill(0, base, base + 9);
        for (let k: number = 0; k < 4; ++k) {
          const w: number = weights[4 * v + k]!;
          if (w === 0) continue;
          const joint: IJointTransform = joints[boneIndices[4 * v + k]!]!;
          writeRotation(joint.rotation, rotation);
          for (let row: number = 0; row < 3; ++row)
            for (let column: number = 0; column < 3; ++column) {
              let value: number = 0;
              for (let inner: number = 0; inner < 3; ++inner)
                value +=
                  rotation[3 * row + inner]! *
                  (joint.scaled
                    ? joint.stretch[3 * inner + column]!
                    : inner === column
                      ? 1
                      : 0);
              out[base + 3 * row + column] =
                out[base + 3 * row + column]! + (w * value) / total;
            }
        }
        continue;
      }
      // The scale phase's linear part: I plus the weighted mean of each
      // scaled influence's departure from I.
      scale.fill(0);
      scale[0] = 1;
      scale[4] = 1;
      scale[8] = 1;
      const pivot: IAutoMovieQuaternion = joints[pivotOf(v)]!.rotation;
      let r0: number = 0;
      let r1: number = 0;
      let r2: number = 0;
      let r3: number = 0;
      for (let k: number = 0; k < 4; ++k) {
        const w: number = weights[4 * v + k]!;
        if (w === 0) continue;
        const joint: IJointTransform = joints[boneIndices[4 * v + k]!]!;
        if (joint.scaled)
          for (let entry: number = 0; entry < 9; ++entry)
            scale[entry] =
              scale[entry]! +
              (w * (joint.stretch[entry]! - (entry % 4 === 0 ? 1 : 0))) / total;
        const q: IAutoMovieQuaternion = joint.rotation;
        const aligned: number =
          q.x * pivot.x + q.y * pivot.y + q.z * pivot.z + q.w * pivot.w < 0
            ? -w
            : w;
        r0 += aligned * q.x;
        r1 += aligned * q.y;
        r2 += aligned * q.z;
        r3 += aligned * q.w;
      }
      const length: number = Math.hypot(r0, r1, r2, r3);
      writeRotation(
        { x: r0 / length, y: r1 / length, z: r2 / length, w: r3 / length },
        rotation,
      );
      for (let row: number = 0; row < 3; ++row)
        for (let column: number = 0; column < 3; ++column) {
          let value: number = 0;
          for (let inner: number = 0; inner < 3; ++inner)
            value += rotation[3 * row + inner]! * scale[3 * inner + column]!;
          out[base + 3 * row + column] = value;
        }
    }
    return out;
  };

  /** The joint of the vertex's largest weight, the first of equal ones. */
  function pivotOf(v: number): number {
    let best: number = 0;
    for (let k: number = 1; k < 4; ++k)
      if (weights[4 * v + k]! > weights[4 * v + best]!) best = k;
    return boneIndices[4 * v + best]!;
  }
}

/** Row-major rotation matrix of a unit quaternion. */
function writeRotation(q: IAutoMovieQuaternion, out: Float64Array): void {
  const { x, y, z, w } = q;
  out[0] = 1 - 2 * (y * y + z * z);
  out[1] = 2 * (x * y - z * w);
  out[2] = 2 * (x * z + y * w);
  out[3] = 2 * (x * y + z * w);
  out[4] = 1 - 2 * (x * x + z * z);
  out[5] = 2 * (y * z - x * w);
  out[6] = 2 * (x * z - y * w);
  out[7] = 2 * (y * z + x * w);
  out[8] = 1 - 2 * (x * x + y * y);
}
