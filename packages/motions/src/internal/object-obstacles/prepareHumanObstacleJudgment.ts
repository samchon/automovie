import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionObstacleAperture,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanObstacleSolid } from "./IHumanObstacleSolid";

/**
 * Why a path that enters an obstacle is blocked by it, or null when it goes
 * through an opening that clears the body.
 */
export function prepareHumanObstacleJudgment(
  obstacle: IAutoMovieMotionHumanObstacle,
  need: IAutoMovieMotionHumanObstacle.INeed,
): IHumanObstacleSolid["judged"] {
  const apertures: readonly IAutoMovieMotionObstacleAperture[] =
    obstacle.apertures ?? [];
  return (
    from: IAutoMovieVector3,
    dx: number,
    dz: number,
  ): IAutoMovieMotionHumanObstacle.IBlock | null => {
    const solid: IAutoMovieMotionHumanObstacle.IBlock = {
      subject: obstacle.subject,
      at: from,
      distance: 0,
      cause: "solid",
    };
    for (const aperture of apertures) {
      // Where the path crosses the opening's line, as a ratio of the path
      // and as a signed distance from the opening's middle along its width.
      const cross: number = dx * aperture.across.z - dz * aperture.across.x;
      if (Math.abs(cross) < 1e-12) continue;
      const ax: number = aperture.at.x - from.x;
      const az: number = aperture.at.z - from.z;
      const ratio: number =
        (ax * aperture.across.z - az * aperture.across.x) / cross;
      if (ratio < 0 || ratio > 1) continue;
      const offset: number = (ax * dz - az * dx) / cross;
      if (Math.abs(offset) > aperture.width / 2) continue;
      const room: number = 2 * (aperture.width / 2 - Math.abs(offset));
      if (room < need.breadth)
        return {
          ...solid,
          cause: "narrow",
          aperture: aperture.id,
          short: { has: room, needs: need.breadth },
        };
      if (aperture.height < need.height)
        return {
          ...solid,
          cause: "headroom",
          aperture: aperture.id,
          short: { has: aperture.height, needs: need.height },
        };
      return null;
    }
    return solid;
  };
}
