import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRig,
} from "@automovie/interface";

import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntilAny } from "../rig-ties/shutUntilAny";

/**
 * Doors that stay shut until a handle is pulled. Each has a channel `<door>Release`,
 * which stands for a pull of its handle on either side.
 *
 * @param doors The doors' joints.
 */
export function tieHandledDoors<Dimension extends string>(
  doors: readonly string[],
): IAutoMovieModelDeclaration.INode<
  Pick<IAutoMovieModelRig, "channels" | "couplings">,
  Dimension
> {
  return {
    channels: doors.map((door) => releaseChannel(`${door}Release`)),
    couplings: doors.map((door) =>
      shutUntilAny<Dimension>(door, [{ by: `${door}Release` }]),
    ),
  };
}
