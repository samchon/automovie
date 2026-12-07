import type { IAutoMoviePhysicalRecoveryState } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import { preparePhysicalAuthoredCenter } from "./preparePhysicalAuthoredCenter";

export function preparePhysicalBalancePlanOmega(
  profile: AutoMovieEnginePhysicalBalance.IPlanSense["profile"],
): (
  sense: AutoMovieEnginePhysicalBalance.IPlanSense,
  state: Readonly<IAutoMoviePhysicalRecoveryState>,
) => number {
  /*
   * The pendulum's rate, IHMC's omega0: sqrt(g / z0), z0 the authored centre of
   * mass's height over the floor (`preparePhysicalAuthoredCenter`).
   * @param profile The body's segments and mass.
   * @returns The reader of the rate, per second.
   */
  const centerOf: ReturnType<typeof preparePhysicalAuthoredCenter> =
    preparePhysicalAuthoredCenter(profile);
  return (
    sense: AutoMovieEnginePhysicalBalance.IPlanSense,
    state: Readonly<IAutoMoviePhysicalRecoveryState>,
  ): number =>
    Math.sqrt(
      sense.gravity / Math.max(1e-6, centerOf(sense, state).y - sense.floor),
    );
}
