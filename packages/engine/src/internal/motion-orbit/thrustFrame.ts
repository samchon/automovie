import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { IThrustFrame } from "./IThrustFrame";
import { normalizedDerivative } from "./normalizedDerivative";

/** Read the thrust frame and its spatial rate from its basis derivatives. */
export function thrustFrame(
  position: IAutoMovieVector3,
  force: IAutoMovieVector3,
  derivative: IAutoMovieVector3,
): IThrustFrame {
  const forceLength: number = AutoMovieEngineVector3.length(force);
  const up: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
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
  const left: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    across,
    1 / acrossLength,
  );
  const leftRate: IAutoMovieVector3 = normalizedDerivative(
    left,
    { x: upRate.y, y: -upRate.x, z: 0 },
    acrossLength,
  );
  const ahead: IAutoMovieVector3 = AutoMovieEngineVector3.cross(left, up);
  const aheadRate: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.cross(leftRate, up),
    AutoMovieEngineVector3.cross(left, upRate),
  );
  return {
    transform: {
      position,
      rotation: AutoMovieEngineMath.quaternionFromBasis(left, up, ahead),
    },
    angularVelocity: AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.cross(left, leftRate),
          AutoMovieEngineVector3.cross(up, upRate),
        ),
        AutoMovieEngineVector3.cross(ahead, aheadRate),
      ),
      0.5,
    ),
  };
}
