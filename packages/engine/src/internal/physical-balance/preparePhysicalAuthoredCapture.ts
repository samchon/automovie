import type {
  IAutoMoviePhysicalRecoveryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAuthoredCaptureDesired } from "./IAuthoredCaptureDesired";
import type { IAuthoredCaptureProfile } from "./IAuthoredCaptureProfile";
import type { IAuthoredCaptureSense } from "./IAuthoredCaptureSense";
import { preparePhysicalAuthoredCenter } from "./preparePhysicalAuthoredCenter";

/**
 * Prepare the authored capture point and its horizontal velocity.
 *
 * The divergent component uses position + velocity / omega. This follows the
 * plan command at the same stage as the IHMC balance planner.
 */
export function preparePhysicalAuthoredCapture(
  profile: IAuthoredCaptureProfile,
): (
  sense: IAuthoredCaptureSense,
  state: Readonly<IAutoMoviePhysicalRecoveryState>,
  omega: number,
) => IAuthoredCaptureDesired {
  const centerOf: ReturnType<typeof preparePhysicalAuthoredCenter> =
    preparePhysicalAuthoredCenter(profile);
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  return (sense, state, omega) => {
    const center: IAutoMovieVector3 = centerOf(sense, state);
    const velocity: IAutoMovieVector3 = sense.command?.velocity ?? zero;
    const acceleration: IAutoMovieVector3 = sense.command?.acceleration ?? zero;
    return {
      position: {
        x: center.x + velocity.x / omega,
        z: center.z + velocity.z / omega,
      },
      velocity: {
        x: velocity.x + acceleration.x / omega,
        z: velocity.z + acceleration.z / omega,
      },
    };
  };
}
