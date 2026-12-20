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
  const places: number[][] = joints.map(
    ({ position }: IHumanBodyWeightSource.IJoint): number[] =>
      spline.map(position, []),
  );
  const carried: number[][] = joints.map((): number[] => []);
  for (let v: number = 0; v + 1 < rows.starts.length; ++v)
    for (let k: number = rows.starts[v]!; k < rows.starts[v + 1]!; ++k)
      if (rows.weights[k]! > 0.01) carried[rows.slots[k]!]!.push(v);
  const turns: IAutoMovieQuaternion[] = [];
  joints.forEach((joint: IHumanBodyWeightSource.IJoint, j: number): void => {
    const children: number[] = joints.flatMap(
      ({ parent }: IHumanBodyWeightSource.IJoint, i: number): number[] =>
        parent === j ? [i] : [],
    );
    if (joint.parent < 0 || children.length === 0) {
      turns[j] = turns[joint.parent] ?? { x: 0, y: 0, z: 0, w: 1 };
      return;
    }
    const surface: IAutoMovieQuaternion = alignHumanVectors(
      offsets(template.positions, carried[j]!, joint.position),
      offsets(positions, carried[j]!, places[j]!),
    );
    const bound: number[] = children.flatMap((i: number): number[] => {
      const child: AutoMovieVector3Tuple = joints[i]!.position;
      const { x, y, z }: IAutoMovieVector3 = Q.rotateVector(surface, {
        x: child[0] - joint.position[0],
        y: child[1] - joint.position[1],
        z: child[2] - joint.position[2],
      });
      return [x, y, z];
    });
    const chain: IAutoMovieQuaternion = alignHumanVectors(
      bound,
      children.flatMap((i: number): number[] =>
        places[i]!.map((x: number, k: number): number => x - places[j]![k]!),
      ),
    );
    turns[j] = Q.multiply(chain, surface);
  });
  return turns.map(
    (turn: IAutoMovieQuaternion, j: number): IAutoMovieQuaternion => {
      const [x, y, z, w] = joints[j]!.rotation;
      return Q.normalize(Q.multiply(turn, { x, y, z, w }));
    },
  );
}

/** The vertices' places from one centre. */
function offsets(
  positions: ArrayLike<number>,
  vertices: readonly number[],
  centre: readonly number[],
): number[] {
  return vertices.flatMap((v: number): number[] =>
    centre.map((x: number, k: number): number => positions[3 * v + k]! - x),
  );
}
