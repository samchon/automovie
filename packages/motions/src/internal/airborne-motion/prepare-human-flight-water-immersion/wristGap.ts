import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Measure a fixed entry shape's lowest wrist above the hips, metres. */
export function wristGap(
  posture: IAutoMovieMotionHumanPosture,
  markers: IAutoMovieResolvedBones,
  wristHeight: number,
): number {
  if (Object.values(posture.digits ?? {}).some((goal) => goal !== undefined))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "shape",
      value: "digit goal",
      reason: "the fixed entry shape needs direct joint angles",
      fix: "key the digits with direct angles before lining up for entry",
    });
  let highest: number = wristHeight;
  for (const marker of markers) {
    if (marker === undefined) continue;
    const height: number = marker.worldPosition.y;
    if (height < wristHeight)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "shape",
        value: height - wristHeight,
        reason: "a body marker is below the leading wrist",
        fix: "key an entry shape with a wrist below the hips, head and feet",
      });
    highest = Math.max(highest, height);
  }
  return highest - wristHeight;
}
