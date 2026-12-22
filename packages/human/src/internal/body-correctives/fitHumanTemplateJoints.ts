import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBodyTemplateRegistration } from "../body-weights/IHumanBodyTemplateRegistration";
import type { IHumanBodyWeightRows } from "../body-weights/IHumanBodyWeightRows";
import type { IHumanBodyWeightSource } from "../body-weights/IHumanBodyWeightSource";
import { alignHumanVectors } from "./alignHumanVectors";

const Q = AutoMovieGeometryQuaternion;

/**
 * Fit the template's joint rotations to its registered surface.
 *
 * Source: NVIDIA SOMA-X (01ab5b5, Apache-2.0),
 * `soma/geometry/skeleton_transfer.py`, `SkeletonTransfer.fit_joint_rotations`.
 * Each joint's vertices turn it first, and its children's places then. The
 * joints stand where the registration carries them, in the place of the
 * source's `fit_joint_positions`. A joint without children rides its parent.
 *
 * @param joints The template's joints, parents first, the first a virtual root.
 * @param rows The template's weights by those joints.
 * @param registration The registered template.
 * @returns Each joint's rotation to the world at the registered rest pose.
 */
export function fitHumanTemplateJoints(
  joints: readonly IHumanBodyWeightSource.IJoint[],
  rows: IHumanBodyWeightRows,
  { template, spline, positions }: IHumanBodyTemplateRegistration,
): IAutoMovieQuaternion[] {
  const jointCount: number = joints.length;
  const places: number[][] = new Array<number[]>(jointCount);
  const childrenOf: number[][] = new Array<number[]>(jointCount);
  const carried: number[][] = new Array<number[]>(jointCount);
  for (let j: number = 0; j < jointCount; ++j) {
    places[j] = spline.map(joints[j]!.position, []);
    childrenOf[j] = [];
    carried[j] = [];
  }
  for (let i: number = 0; i < jointCount; ++i) {
    const parent: number = joints[i]!.parent;
    if (parent >= 0) childrenOf[parent]!.push(i);
  }
  for (let v: number = 0; v + 1 < rows.starts.length; ++v)
    for (let k: number = rows.starts[v]!; k < rows.starts[v + 1]!; ++k)
      if (rows.weights[k]! > 0.01) carried[rows.slots[k]!]!.push(v);

  const turns: IAutoMovieQuaternion[] = new Array<IAutoMovieQuaternion>(
    jointCount,
  );
  for (let j: number = 0; j < jointCount; ++j) {
    const joint: IHumanBodyWeightSource.IJoint = joints[j]!;
    const children: number[] = childrenOf[j]!;
    if (joint.parent < 0 || children.length === 0) {
      turns[j] = turns[joint.parent] ?? { x: 0, y: 0, z: 0, w: 1 };
      continue;
    }
    const surface: IAutoMovieQuaternion = alignHumanVectors(
      offsets(template.positions, carried[j]!, joint.position),
      offsets(positions, carried[j]!, places[j]!),
    );
    const childCount: number = children.length;
    const bound: Float64Array = new Float64Array(3 * childCount);
    const targetChild: Float64Array = new Float64Array(3 * childCount);
    const jPos: AutoMovieVector3Tuple = joint.position;
    const pPos: number[] = places[j]!;
    for (let c: number = 0; c < childCount; ++c) {
      const i: number = children[c]!;
      const child: AutoMovieVector3Tuple = joints[i]!.position;
      const { x, y, z }: IAutoMovieVector3 = Q.rotateVector(surface, {
        x: child[0] - jPos[0],
        y: child[1] - jPos[1],
        z: child[2] - jPos[2],
      });
      const o: number = 3 * c;
      bound[o] = x;
      bound[o + 1] = y;
      bound[o + 2] = z;
      const pi: number[] = places[i]!;
      targetChild[o] = pi[0]! - pPos[0]!;
      targetChild[o + 1] = pi[1]! - pPos[1]!;
      targetChild[o + 2] = pi[2]! - pPos[2]!;
    }
    const chain: IAutoMovieQuaternion = alignHumanVectors(bound, targetChild);
    turns[j] = Q.multiply(chain, surface);
  }
  const result: IAutoMovieQuaternion[] = new Array<IAutoMovieQuaternion>(
    jointCount,
  );
  for (let j: number = 0; j < jointCount; ++j) {
    const [x, y, z, w] = joints[j]!.rotation;
    result[j] = Q.normalize(Q.multiply(turns[j]!, { x, y, z, w }));
  }
  return result;
}

/** The vertices' places from one centre. */
function offsets(
  positions: ArrayLike<number>,
  vertices: readonly number[],
  centre: readonly number[],
): Float64Array {
  const count: number = vertices.length;
  const out: Float64Array = new Float64Array(3 * count);
  const cx: number = centre[0]!;
  const cy: number = centre[1]!;
  const cz: number = centre[2]!;
  for (let i: number = 0; i < count; ++i) {
    const src: number = 3 * vertices[i]!;
    const dst: number = 3 * i;
    out[dst] = positions[src]! - cx;
    out[dst + 1] = positions[src + 1]! - cy;
    out[dst + 2] = positions[src + 2]! - cz;
  }
  return out;
}
