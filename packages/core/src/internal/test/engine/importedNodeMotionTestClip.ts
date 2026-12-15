import type { IAutoMovieClip } from "@automovie/interface";

import {
  importedNodeMotionTestRotation as rotation,
} from "./importedNodeMotionTestRotation";


/**
 * Preserve the existing one-second pelvis/spine imported-node take.
 */
export function importedNodeMotionTestClip(): IAutoMovieClip {
  return {
    id: "captured-take",
    name: "Captured take",
    duration: 1,
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: "pelvis-node", path: "translation" },
        times: [0, 1],
        values: [0, 1, 0, 2, 1, 0],
        interpolation: "linear",
      },
      rotation("pelvis-node", [0, 1], [0, 0, 0, 1, 0, 0, 0, 1]),
      rotation(
        "spine-node",
        [0, 0.5, 1],
        [0, 0, 0, 1, Math.SQRT1_2, 0, 0, Math.SQRT1_2, 0, 0, 0, 1],
      ),
    ],
  };
}
