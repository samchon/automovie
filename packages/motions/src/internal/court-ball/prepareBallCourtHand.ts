import type { AutoMovieHumanSide } from "@automovie/interface";

import type { BallCourtHandKind } from "./BallCourtHandKind";
import type { IBallCourtHandTarget } from "./IBallCourtHandTarget";

/** Prepare the palm's path through release and follow-through in the shoulder frame. */
export function prepareBallCourtHand(
  kind: BallCourtHandKind,
  side: AutoMovieHumanSide,
  width: number,
  arm: number,
  radius: number,
): (u: number, follow: number) => IBallCourtHandTarget {
  const sign: number = side === "left" ? 1 : -1;
  switch (kind) {
    case "dribbleRelease":
      return (u: number): IBallCourtHandTarget => ({
        offset: {
          x: sign * (width + 0.09 * arm),
          y: -(0.39 + 0.34 * u) * arm,
          z: 0.27 * arm,
        },
        facing: { x: 0, y: -1, z: 0 },
      });
    case "handballThrow":
      return (u: number, follow: number): IBallCourtHandTarget => ({
        offset: {
          x: sign * (width + (0.37 - 0.19 * u) * arm),
          y: (0.4 + 0.2 * u - 0.36 * follow) * arm,
          z: (-0.2 + 0.71 * u + 0.15 * follow) * arm,
        },
        facing: { x: 0, y: 0, z: 1 },
      });
    case "setShot":
      return (u: number): IBallCourtHandTarget => ({
        offset: {
          x: sign * radius,
          y: (0.18 + 0.67 * u) * arm,
          z: (0.34 + 0.08 * u) * arm,
        },
        facing: { x: -sign * (1 - u), y: u, z: 0.4 * u },
      });
    case "bouncePass":
    case "chestPass": {
      const drop: number = kind === "bouncePass" ? 0.27 : 0.05;
      return (u: number, follow: number): IBallCourtHandTarget => ({
        offset: {
          x: sign * (radius + 0.06 * arm * follow),
          y: (-0.2 - drop * u) * arm,
          z: (0.31 + 0.45 * u + 0.08 * follow) * arm,
        },
        facing: {
          x: -sign,
          y: kind === "bouncePass" ? -0.4 * u : 0,
          z: u,
        },
      });
    }
  }
}
