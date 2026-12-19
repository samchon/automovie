import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanObstacleSolid } from "../../object-obstacles/IHumanObstacleSolid";
import { prepareHumanObstacleEntry } from "../../object-obstacles/prepareHumanObstacleEntry";
import { prepareHumanObstacleJudgment } from "../../object-obstacles/prepareHumanObstacleJudgment";

/**
 * Bind an ordered obstacle clearance check for the breadth and height a person
 * requires along a straight floor segment.
 *
 * Continuous interval clearance follows `ipc-sim/ipc-toolkit` commit
 * `e1b30134a6c48cba47133780d1829b02c355f453`
 * (`src/ipc/ccd/nonlinear_ccd.cpp`, `conservative_piecewise_linear_ccd`).
 */
export function prepareObstacleBlocking(
  obstacles: readonly IAutoMovieMotionHumanObstacle[],
  need: IAutoMovieMotionHumanObstacle.INeed,
): (
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
) => IAutoMovieMotionHumanObstacle.IBlock | null {
  const solids: readonly IHumanObstacleSolid[] = obstacles
    .filter(
      (obstacle: IAutoMovieMotionHumanObstacle): boolean =>
        obstacle.bottom < need.height && obstacle.top > 0,
    )
    .map(
      (obstacle: IAutoMovieMotionHumanObstacle): IHumanObstacleSolid => ({
        enters: prepareHumanObstacleEntry(obstacle.footprint, need.breadth),
        judged:
          obstacle.bottom > 0
            ? (
                from: IAutoMovieVector3,
              ): IAutoMovieMotionHumanObstacle.IBlock => ({
                subject: obstacle.subject,
                at: from,
                distance: 0,
                cause: "headroom",
                short: { has: obstacle.bottom, needs: need.height },
              })
            : prepareHumanObstacleJudgment(obstacle, need),
      }),
    );
  return (
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): IAutoMovieMotionHumanObstacle.IBlock | null => {
    const dx: number = to.x - from.x;
    const dz: number = to.z - from.z;
    const length: number = Math.hypot(dx, dz);
    let nearest: IAutoMovieMotionHumanObstacle.IBlock | null = null;
    for (const { enters, judged } of solids) {
      const entered: number | null = enters(from, dx, dz);
      if (entered === null) continue;
      const block: IAutoMovieMotionHumanObstacle.IBlock | null = judged(
        from,
        dx,
        dz,
      );
      if (block === null) continue;
      const distance: number = entered * length;
      if (nearest === null || distance < nearest.distance)
        nearest = {
          ...block,
          at: { x: from.x + dx * entered, y: 0, z: from.z + dz * entered },
          distance,
        };
    }
    return nearest;
  };
}
