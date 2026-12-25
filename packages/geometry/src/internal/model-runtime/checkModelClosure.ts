import type { IAutoMovieTransform } from "@automovie/interface";

import { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";
import { length } from "../vectors/vector3";
import { hypotBinary64 } from "../binary64/binary64Operations";

/** Compare all six constraints without imposing an artificial displacement on either endpoint. */
export function checkModelClosure(
  a: IAutoMovieTransform,
  b: IAutoMovieTransform,
): void {
  const delta = prepareRelative({ position: a.translation, rotation: a.rotation })(
    {
      position: b.translation,
      rotation: b.rotation,
    },
  );
  const { x, y, z } = delta.rotation;
  const scale = Math.max(1, length(a.translation), length(b.translation));
  // Two independently composed anchor frames, with a unit quaternion each.
  const roundoff = 64 * Number.EPSILON;
  if (
    !(length(delta.position) <= roundoff * scale &&
    hypotBinary64(x, y, z) <= roundoff)
  )
    throw new RangeError("Connection anchors do not coincide in position and orientation");
}
