import type { IAutoMovieMotionHumanStretch } from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";
import { FamilyCaseKit } from "./FamilyCaseKit";

/** Named exercise cases whose capture needs the prepared stretch template. */
export function stretchCases(
  bodies: readonly string[] = ["m-average"],
): IMotionCaptureCase[] {
  const kinds = [
    "neckSide",
    "crossBody",
    "overheadSide",
    "quadriceps",
    "tree",
  ] satisfies readonly IAutoMovieMotionHumanStretch.Kind[];
  return bodies.flatMap((id) => {
    const suffix: string = bodies.length === 1 ? "" : `-${id}`;
    return kinds.map((kind) =>
      FamilyCaseKit.refused(
        `stretch-${kind}${suffix}`,
        "The stretch action has no prepared template.",
      ),
    );
  });
}
