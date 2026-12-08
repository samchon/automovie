import type {
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfilePendulum,
} from "@automovie/interface";

import { AutoMovieEngineEllipticFunctions } from "../../../math/AutoMovieEngineEllipticFunctions";
import type { IPreparedMotionPendulum } from "./IPreparedMotionPendulum";
import { motionPendulumFrequency } from "./motionPendulumFrequency";

/**
 * Prepare a release, refusing figures that are not positive and a release
 * at or beyond the inverted balance.
 */
export function prepareMotionPendulum(profile: IAutoMovieMotionProfilePendulum): IPreparedMotionPendulum {
  const body: IAutoMovieMotionProfile.IBody = profile.pendulum;
  for (const axis of ["mass", "moment", "arm"] as const)
    if (body[axis] <= 0)
      throw new Error(
        `AutoMovieEngineMotionProfile: pendulum.${axis} ${body[axis]} is not positive`,
      );
  const reach: number = Math.abs(profile.release - body.rest);
  if (reach >= 180)
    throw new Error(
      `AutoMovieEngineMotionProfile: a release ${reach} degrees from rest is not within the libration well below 180 degrees`,
    );
  const amplitude: number = ((profile.release - body.rest) * Math.PI) / 180;
  const k: number = Math.sin(amplitude / 2);
  const complement: number = Math.cos(amplitude / 2);
  return {
    amplitude,
    omega: motionPendulumFrequency(body),
    k,
    complement,
    parameter: k * k,
    // `ellpk` takes the complementary parameter `1 - m = k'^2`, read directly from the cosine so a small swing loses nothing to `1 - k^2`.
    quarter: AutoMovieEngineEllipticFunctions.firstKind(
      complement * complement,
    ),
  };
}
