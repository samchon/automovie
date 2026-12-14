import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanEntryState,
  IAutoMoviePose,
  IAutoMoviePoseVelocity,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Whether two entry readings at the same film second have bit-identical poses,
 * pose velocities, root accelerations and foot rates, so changing the cut's
 * blend duration did not alter any input the template observes.
 */
export function sameHumanEntryRates(
  left: IAutoMovieMotionHumanEntryState,
  right: IAutoMovieMotionHumanEntryState,
): boolean {
  return (
    samePose(left.pose, right.pose) &&
    sameVelocity(left.velocity, right.velocity) &&
    sameVector(left.acceleration, right.acceleration) &&
    sameFoot(left.feet.left, right.feet.left) &&
    sameFoot(left.feet.right, right.feet.right)
  );
}

function sameVector(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}

function sameQuaternion(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w;
}

function sameTriple(
  a: readonly [number, number, number] | undefined,
  b: readonly [number, number, number] | undefined,
): boolean {
  if (a === b) return true;
  if (a === undefined || b === undefined) return false;
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

function sameJointPose(
  a: IAutoMovieJointPose,
  b: IAutoMovieJointPose,
): boolean {
  return (
    a.bone === b.bone &&
    a.flexion === b.flexion &&
    a.abduction === b.abduction &&
    a.twist === b.twist
  );
}

function samePose(a: IAutoMoviePose, b: IAutoMoviePose): boolean {
  if (a === b) return true;
  if (a.skeleton !== b.skeleton || a.compression !== b.compression)
    return false;
  if (a.root !== b.root) {
    if (a.root === null || b.root === null) return false;
    if (
      !sameVector(a.root.translation, b.root.translation) ||
      !sameQuaternion(a.root.rotation, b.root.rotation) ||
      !sameVector(a.root.scale, b.root.scale)
    )
      return false;
  }
  if (a.joints.length !== b.joints.length) return false;
  for (let i: number = 0; i < a.joints.length; ++i)
    if (!sameJointPose(a.joints[i]!, b.joints[i]!)) return false;
  return true;
}

function sameVelocity(
  a: IAutoMoviePoseVelocity,
  b: IAutoMoviePoseVelocity,
): boolean {
  if (a === b) return true;
  if (!sameVector(a.linear, b.linear) || !sameVector(a.angular, b.angular))
    return false;
  const jointLength: number = Math.max(a.joints.length, b.joints.length);
  for (let i: number = 0; i < jointLength; ++i)
    if (!sameTriple(a.joints[i], b.joints[i])) return false;
  const spinLength: number = Math.max(a.spins.length, b.spins.length);
  for (let i: number = 0; i < spinLength; ++i) {
    const left: IAutoMovieVector3 | undefined = a.spins[i];
    const right: IAutoMovieVector3 | undefined = b.spins[i];
    if (left === right) continue;
    if (left === undefined || right === undefined || !sameVector(left, right))
      return false;
  }
  return true;
}

function sameFoot(
  a: IAutoMovieMotionHumanEntryState.IFoot,
  b: IAutoMovieMotionHumanEntryState.IFoot,
): boolean {
  return (
    a.planted === b.planted &&
    sameVector(a.ankle, b.ankle) &&
    sameQuaternion(a.rotation, b.rotation) &&
    sameVector(a.velocity, b.velocity) &&
    sameVector(a.acceleration, b.acceleration) &&
    sameVector(a.spin, b.spin)
  );
}
