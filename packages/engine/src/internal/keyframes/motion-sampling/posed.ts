import { IAutoMoviePose } from "@automovie/interface";
import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import type { Angles } from "./Angles";
import type { IPosed } from "./IPosed";

export function posed(pose: IAutoMoviePose): IPosed {
  const order: number[] = [];
  const angles: (Angles | undefined)[] = [];
  for (const joint of pose.joints) {
    const index: number = AutoMovieEngineBoneIndex[joint.bone];
    if (angles[index] === undefined) order.push(index);
    angles[index] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  }
  return { order, angles };
}
