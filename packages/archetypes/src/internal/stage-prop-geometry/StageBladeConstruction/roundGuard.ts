import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { Decorate } from "./Decorate";
import type { IProfile } from "./IProfile";

/**
 * Add the cylindrical guard used by fencing and practice silhouettes.
 */
export function roundGuard(
  builder: Parameters<Decorate>[0],
  profile: IProfile,
): void {
  const { gripLength, guardRadius, guardDepth }: IProfile = profile;
  builder.rod(
    "guard",
    guardRadius,
    AutoMovieEngineVector3.create(0, gripLength, 0),
    AutoMovieEngineVector3.create(0, gripLength + guardDepth, 0),
    { color: "#6f6687" },
  );
}
