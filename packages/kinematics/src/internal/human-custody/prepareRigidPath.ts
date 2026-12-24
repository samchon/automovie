import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import type { IFrameKey } from "./IFrameKey";

// Drake a09e1934 common/trajectories/piecewise_pose.cc:27-40,62-65 and
// test/piecewise_pose_test.cc:82-94 pair translation and slerp on one clock.
// The right span owns a break (piecewise_trajectory.cc:54-82 and
// test/piecewise_trajectory_test.cc:53-80).
// Each rest-to-rest span uses Klampt 371bb984 Python/klampt/model/trajectory.py:2143-2145.
export function prepareRigidPath(
  keys: readonly IFrameKey[],
): ((second: number) => Frame) | null {
  const first: IFrameKey | undefined = keys[0];
  if (!first) return null;
  const spans: ((second: number) => Frame)[] = [];
  const { share } = Sampling.prepareMinimumJerk();
  for (let i: number = 1; i < keys.length; ++i) {
    const a: IFrameKey = keys[i - 1]!;
    const b: IFrameKey = keys[i]!;
    const duration: number = b.time - a.time;
    if (duration > 0) {
      // Strictly increasing rigid key times.
    } else return null;
    const position = V.prepareLerp(a.pose.position, b.pose.position);
    const rotation = Q.prepareSlerp(a.pose.rotation, b.pose.rotation);
    spans.push((second: number): Frame => {
      const u: number = share((second - a.time) / duration);
      return { position: position(u), rotation: rotation(u) };
    });
  }
  return (second: number): Frame => {
    if (second <= first.time) return first.pose;
    let low: number = 0;
    let high: number = spans.length;
    while (low < high) {
      const mid: number = Math.floor((low + high) / 2);
      if (second < keys[mid + 1]!.time) high = mid;
      else low = mid + 1;
    }
    return low === spans.length || keys[low]!.time === second
      ? keys[low]!.pose
      : spans[low]!(second);
  };
}
