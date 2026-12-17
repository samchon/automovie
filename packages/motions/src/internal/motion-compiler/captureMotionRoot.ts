import type {
  IAutoMovieMotionCapture,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionTransformTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Sample a single root without resolving joints when a root projection exists. */
export function captureMotionRoot(
  command: IAutoMovieMotionCapture,
  plan: IAutoMovieMotionEntityPlan,
  instant: number,
  start: number,
  end: number,
  prepared?: IAutoMovieMotionEntityPlan["root"],
): IAutoMovieMotionTransformTrack | undefined {
  const root: IAutoMovieMotionEntityPlan["root"] = prepared ?? plan.root;
  const frame: IAutoMovieRigidTransform = root === undefined
    ? plan.pose(instant).root
    : root.call(plan, instant);
  const position: IAutoMovieRigidTransform["position"] = { ...frame.position };
  const rotation: IAutoMovieRigidTransform["rotation"] = { ...frame.rotation };
  if (!Number.isFinite(position.x) || !Number.isFinite(position.y) || !Number.isFinite(position.z) ||
      !(Math.abs(Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w) - 1) <=
        1e-6)) return undefined;
  return {
    type: "transform",
    channel: { ...command.channel },
    start,
    end,
    at(time: number): IAutoMovieRigidTransform {
      if (!Number.isFinite(time))
        throw new RangeError("A frame sample requires finite film seconds.");
      return { position: { ...position }, rotation: { ...rotation } };
    },
  };
}
