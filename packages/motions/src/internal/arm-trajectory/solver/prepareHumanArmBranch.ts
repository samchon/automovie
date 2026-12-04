import {
  AutoMovieEngineMath,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareReadHumanArmJointRotation } from "../../../posture/internal/prepareReadHumanArmJointRotation";

/*
 * A shoulder's clinical triple on the reading nearest another triple.
 *
 * Three clinical angles name a rotation twice over: turning one of them to its
 * supplement and the other two by a half turn names the same rotation. A decode
 * taken alone picks one of the two by the joint's ranges, so two neighbouring
 * rotations of a moving arm can be read on different ones, and a reading whose
 * angles then leave the range is clamped where it is shown: measured on a drink
 * over a held object, the shoulder read (60.4, -42.1, -75.8) and then (119.7,
 * 135.2, 102.8) degrees one sample later, the same rotation within three
 * degrees, and the elbow jumped 104.78 mm. Of the readings that show the
 * rotation itself (`readHumanArmJointRotation`, which clamps as the display
 * does), this takes the one nearest the given triple.
 * Parameter setup: The arm.
 * Returns: The reader of the triple at the shoulder's rotation from its rest,
 * its clinical triple as decoded alone and the triple to stay near, the reading
 * before it, degrees: the decoded triple itself when no other reading shows the
 * rotation nearer.
 */
export function prepareHumanArmBranch(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
): (
  shoulder: IAutoMovieQuaternion,
  read: readonly [number, number, number],
  near: readonly [number, number, number],
) => [number, number, number] {
  const shown: number = Math.cos(
    (0.5 * AutoMovieEngineRomTolerance * Math.PI) / 180,
  );
  const upper: IAutoMovieMotionHumanArmGeometry.ISetup["bones"]["upper"] =
    setup.bones.upper;
  const rotation: ReturnType<typeof prepareReadHumanArmJointRotation> =
    prepareReadHumanArmJointRotation(setup, upper);
  return (
    shoulder: IAutoMovieQuaternion,
    read: readonly [number, number, number],
    near: readonly [number, number, number],
  ): [number, number, number] => {
    let best: [number, number, number] = [read[0], read[1], read[2]];
    let least: number = apart(read, near);
    for (let middle: number = 0; middle < 3; middle++) {
      const other: [number, number, number] = [0, 0, 0];
      for (let k: number = 0; k < 3; k++)
        other[k] = wrap(k === middle ? 180 - read[k]! : read[k]! + 180);
      const distance: number = apart(other, near);
      if (distance >= least) continue;
      const made: IAutoMovieQuaternion = rotation(other);
      const same: number =
        made.x * shoulder.x +
        made.y * shoulder.y +
        made.z * shoulder.z +
        made.w * shoulder.w;
      if (Math.abs(same) < shown) continue;
      best = other;
      least = distance;
    }
    return best;
  };
}

/*
 * An angle in (-180, 180], degrees.
 */
function wrap(angle: number): number {
  const turned: number = AutoMovieEngineMath.wrapDegrees(angle);
  return turned === -180 ? 180 : turned;
}

/*
 * The sum of the squared wrapped differences of two triples.
 */
function apart(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  let sum: number = 0;
  for (let k: number = 0; k < 3; k++) sum += wrap(a[k]! - b[k]!) ** 2;
  return sum;
}
