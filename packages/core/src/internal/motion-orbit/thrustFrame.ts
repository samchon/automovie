import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { IThrustFrame } from "./IThrustFrame";
import { normalizedDerivative } from "./normalizedDerivative";

/** Read the thrust frame and its spatial rate from its basis derivatives. */
export function thrustFrame(
  position: IAutoMovieVector3,
  force: IAutoMovieVector3,
  derivative: IAutoMovieVector3,
): IThrustFrame {
  const forceLength: number = AutoMovieCoreVector3.length(force);
  const up: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    force,
    1 / forceLength,
  );
  const upRate: IAutoMovieVector3 = normalizedDerivative(
    up,
    derivative,
    forceLength,
  );
  const across: IAutoMovieVector3 = { x: up.y, y: -up.x, z: 0 };
  const acrossLength: number = Math.hypot(across.x, across.y);
  const left: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
    across,
    1 / acrossLength,
  );
  const leftRate: IAutoMovieVector3 = normalizedDerivative(
    left,
    { x: upRate.y, y: -upRate.x, z: 0 },
    acrossLength,
  );
  const ahead: IAutoMovieVector3 = AutoMovieCoreVector3.cross(left, up);
  const aheadRate: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    AutoMovieCoreVector3.cross(leftRate, up),
    AutoMovieCoreVector3.cross(left, upRate),
  );
  return {
    transform: {
      position,
      rotation: AutoMovieCoreMath.quaternionFromBasis(left, up, ahead),
    },
    angularVelocity: AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.cross(left, leftRate),
          AutoMovieCoreVector3.cross(up, upRate),
        ),
        AutoMovieCoreVector3.cross(ahead, aheadRate),
      ),
      0.5,
    ),
  };
}
