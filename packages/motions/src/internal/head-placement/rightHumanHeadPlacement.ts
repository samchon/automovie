import type {
  IAutoMovieMotionHumanLimits,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { addWeightedTrunkSpineAngles } from "../trunk-authoring/addWeightedTrunkSpineAngles";

/** Share a head-righting pitch between the neck and head within their ranges. */
export function rightHumanHeadPlacement(
  posture: IAutoMovieMotionHumanPosture,
  pitch: number,
  limits: IAutoMovieMotionHumanLimits["joints"],
): IAutoMovieMotionHumanPosture {
  const neck: number = posture.joints.neck?.[0] ?? 0;
  const head: number = posture.joints.head?.[0] ?? 0;
  const neckRange = limits.neck?.flexion;
  const headRange = limits.head?.flexion;
  const headMin: number = (headRange?.minimum ?? head) - head;
  const headMax: number = (headRange?.maximum ?? head) - head;
  const neckMin: number = (neckRange?.minimum ?? neck) - neck;
  const neckMax: number = (neckRange?.maximum ?? neck) - neck;
  const total: number = Math.min(
    headMax + neckMax,
    Math.max(headMin + neckMin, pitch),
  );
  const atNeck: number = Math.min(
    neckMax,
    total - headMin,
    Math.max(neckMin, total - headMax, total / 2),
  );
  return {
    ...posture,
    joints: {
      ...posture.joints,
      neck: addWeightedTrunkSpineAngles(posture.joints.neck, [atNeck, 0, 0], 1),
      head: addWeightedTrunkSpineAngles(
        posture.joints.head,
        [total - atNeck, 0, 0],
        1,
      ),
    },
  };
}
