import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanTimingTransport } from "../../partner-contact/humanTimingTransport";

/**
 * The free-space transfer time between two hand keys.
 *
 * The keys' positions alone set the distance, and the free-space rule
 * (`humanTimingTransport`) keeps even a short transfer readable on screen.
 */
export function wardrobeTransferDuration(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): number {
  return humanTimingTransport(
    AutoMovieCoreVector3.distance(a.position, b.position),
  );
}
