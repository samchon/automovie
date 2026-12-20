import type {
  IAutoMovieCompiledModel, IAutoMovieCompiledModelPose, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { identity } from "../rigid-transforms/transform/identity";
import { rotateVector } from "../rotation/quaternion";
import { add, length, subtract } from "../vectors/vector3";
import type { poseModel } from "./poseModel";

export function modelSpan(
  line: IAutoMovieCompiledModel.ILine,
  pose: ReturnType<ReturnType<typeof poseModel>>,
): IAutoMovieCompiledModelPose.ILine {
  const from: IAutoMovieVector3 = endpoint(line.from);
  const to: IAutoMovieVector3 = endpoint(line.to);
  const distance: number = length(subtract(to, from));
  return { from, to, length: distance, slack: line.length !== null && line.length > distance };

  function endpoint(end: IAutoMovieCompiledModel.ILineEnd): IAutoMovieVector3 {
    if (end.type === "affordance") {
      const frame = pose.affordances.find((a) => a.id === end.affordance)?.frame;
      if (!frame) throw new RangeError(`Missing line end ${end.affordance}`);
      return add(frame.translation, rotateVector(frame.rotation, { x: end.overhang ?? 0, y: 0, z: 0 }));
    }
    if (end.part === null) return end.at;
    const part = pose.parts.find((p) => p.id === end.part);
    if (!part) throw new RangeError(`Missing line support ${end.part}`);
    const frame: IAutoMovieTransform = part.transform ?? identity();
    return preparePoint({ position: frame.translation, rotation: frame.rotation })(end.at);
  }
}
