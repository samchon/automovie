import { AutoMovieGeometryRigidTransform as Rigid } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IArmTrack } from "./IArmTrack";
import type { IFrameKey } from "./IFrameKey";
import type { IHold } from "./IHold";
import { prepareRigidPath } from "./prepareRigidPath";

// A completed lift keeps the grip in the performer's moving frame.
// Drake a09e1934 math/rigid_transform.h:738-771,809-817 and
// math/test/rigid_transform_test.cc:431-454,499-516.
export function prepareHoldPath(
  hold: IHold,
  row: Reader.IAction,
  keys: readonly IFrameKey[],
  relative: boolean,
  base: (
    performer: string,
    instant: Reader.IInstant,
  ) => Reader.ISubject | undefined,
  carry?: IHold["paths"][number]["carry"],
  bend?: IArmTrack["bend"],
  collar?: IArmTrack["collar"],
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const read = prepareRigidPath(keys);
  const start: number = keys[0]!.time;
  const stop: number = keys[keys.length - 1]!.time;
  const previous = hold.paths.at(-1);
  if (!read || start < row.interval.start || stop > row.interval.end ||
      (previous && previous.stop > start))
    return motionFailure("motion.custody", "timing", hold.prop,
      "strictly ordered keys inside the action", "The prop path overlaps another move or leaves its clock.");
  const last: Frame = keys[keys.length - 1]!.pose;
  const root = relative
    ? undefined
    : base(row.performer, { filmSecond: stop, side: "left" })?.root;
  if (!relative && !root) return motionFailure("motion.custody", "reference", hold.prop,
    "the performer frame at the last key", "A carried pose needs its moving frame.");
  const carried: Frame = root ? Rigid.prepareRelative(root)(last) : last;
  hold.paths.push({
    action: row.action,
    start,
    stop,
    carry,
    bend,
    collar,
    at(second, owner) {
      if (second > stop) return Rigid.prepareCompose(owner.root)(carried);
      const pose: Frame = read(second);
      return relative ? Rigid.prepareCompose(owner.root)(pose) : pose;
    },
  });
  return { success: true, value: null };
}
