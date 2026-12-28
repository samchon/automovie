import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import { joinClipTurns } from "./joinClipTurns";
import type { prepareClipInterpolation } from "./prepareClipInterpolation";

/** The translation and normalized attitude cubics on one continuous key pair. */
export function prepareClipRoot(
  from: IClipPose,
  left: IClipPoseRate,
  to: IClipPose,
  right: IClipPoseRate,
): (read: ReturnType<typeof prepareClipInterpolation>) => Float64Array {
  const a = from.root;
  const b = to.root;
  const departure = left.travel;
  const arrival = right.incomingTravel ?? right.travel;
  const turn = joinClipTurns(
    quaternionAt(a, 3), vectorAt(left.turning, 0),
    quaternionAt(b, 3), vectorAt(right.turning, 0),
  );
  return (read) => {
    const { x, y, z, w } = turn(read);
    return Float64Array.of(
      read(a[0]!, departure[0]!, b[0]!, arrival[0]!),
      read(a[1]!, departure[1]!, b[1]!, arrival[1]!),
      read(a[2]!, departure[2]!, b[2]!, arrival[2]!),
      x, y, z, w,
    );
  };
}
