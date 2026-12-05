import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionObstacleAperture,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Bind an ordered obstacle check for the clearance a person requires. */
export function prepareHumanObstacleBlocking(
  obstacles: readonly IAutoMovieMotionHumanObstacle[],
  need: IAutoMovieMotionHumanObstacle.INeed,
): (
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
) => IAutoMovieMotionHumanObstacle.IBlock | null {
  const solids: readonly ISolid[] = obstacles
    .filter(
      (obstacle: IAutoMovieMotionHumanObstacle): boolean =>
        !(obstacle.bottom >= need.height || obstacle.top <= 0),
    )
    .map(
      (obstacle: IAutoMovieMotionHumanObstacle): ISolid => ({
        enters: prepareHumanObstacleEntry(obstacle.footprint),
        // A solid that starts above the floor and below the body's height (a
        // beam, a lintel) leaves too little headroom under it.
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

/**
 * Why a path that enters an obstacle is blocked by it, or null when it goes
 * through an opening that clears the body.
 */
function prepareHumanObstacleJudgment(
  obstacle: IAutoMovieMotionHumanObstacle,
  need: IAutoMovieMotionHumanObstacle.INeed,
): ISolid["judged"] {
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

/**
 * The share of a path at which it enters a convex footprint, or null when it
 * misses it.
 */
function prepareHumanObstacleEntry(
  footprint: readonly IAutoMovieVector3[],
): ISolid["enters"] {
  // The polygon's turning sense, so the inward side of an edge is known
  // whichever way its corners are listed.
  let area: number = 0;
  for (let i: number = 0; i < footprint.length; i++) {
    const p: IAutoMovieVector3 = footprint[i]!;
    const q: IAutoMovieVector3 = footprint[(i + 1) % footprint.length]!;
    area += p.x * q.z - q.x * p.z;
  }
  const sense: number = area >= 0 ? 1 : -1;
  const edges: readonly IEdge[] = footprint.map(
    (p: IAutoMovieVector3, i: number): IEdge => {
      const q: IAutoMovieVector3 = footprint[(i + 1) % footprint.length]!;
      return { p, ex: q.x - p.x, ez: q.z - p.z };
    },
  );
  return (
    from: IAutoMovieVector3,
    dx: number,
    dz: number,
  ): number | null => {
    let enter: number = 0;
    let leave: number = 1;
    for (const { p, ex, ez } of edges) {
      // Inside is where this reads positive.
      const start: number =
        sense * (ex * (from.z - p.z) - ez * (from.x - p.x));
      const rate: number = sense * (ex * dz - ez * dx);
      if (Math.abs(rate) < 1e-12) {
        if (start < 0) return null;
        continue;
      }
      const ratio: number = -start / rate;
      if (rate > 0) enter = Math.max(enter, ratio);
      else leave = Math.min(leave, ratio);
      if (enter > leave) return null;
    }
    return enter;
  };
}

/**
 * An obstacle low enough to meet the body.
 */
interface ISolid {
  /**
   * The share of a path at which it enters the footprint, from its start and
   * its run; null when it misses it.
   */
  enters: (
    from: IAutoMovieVector3,
    dx: number,
    dz: number,
  ) => number | null;

  /**
   * Why a path that enters it is blocked; null when it clears the body.
   */
  judged: (
    from: IAutoMovieVector3,
    dx: number,
    dz: number,
  ) => IAutoMovieMotionHumanObstacle.IBlock | null;
}

/**
 * An edge of a footprint: its corner and its run to the next.
 */
interface IEdge {
  /**
   * The corner.
   */
  p: IAutoMovieVector3;

  /**
   * The run along x, metres.
   */
  ex: number;

  /**
   * The run along z, metres.
   */
  ez: number;
}
