import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { humanTimingTransport } from "../../../compose/internal/humanTimingTransport";

/*
 * A free-space transfer time, preserving a readable short phase on screen.
 */
export function wardrobeTransferDuration(
  a: IAutoMovieRigidTransform,
  b: IAutoMovieRigidTransform,
): number {
  return Math.max(
    0.23,
    humanTimingTransport(
      AutoMovieEngineVector3.distance(a.position, b.position),
    ),
  );
}
