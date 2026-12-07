import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { HumanArmTrajectoryBox } from "./HumanArmTrajectoryBox";
import { emptyHumanArmTrajectoryBox } from "./emptyHumanArmTrajectoryBox";
import { includeHumanArmTrajectoryBall } from "./includeHumanArmTrajectoryBall";

/** Bound the placed probes belonging to one audit part. */
export function humanArmTrajectoryProbeBox(
  placed: Pick<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">,
  probes: readonly number[],
): HumanArmTrajectoryBox {
  const box: HumanArmTrajectoryBox = emptyHumanArmTrajectoryBox();
  for (const index of probes) {
    const [point, radius] = placed.probes[index]!;
    includeHumanArmTrajectoryBall(box, point, radius);
  }
  return box;
}
