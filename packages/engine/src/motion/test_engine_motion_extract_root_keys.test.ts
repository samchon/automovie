import { AutoMovieEngineMotionClip } from "@automovie/engine";
import type { IAutoMovieClip } from "@automovie/interface";

import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Pins translation and yaw extraction at baked keys.
 *
 * Scenarios:
 * 1. A quarter-turn carries the reference offset into the residual's Z axis.
 * 2. Missing nodes and scale-only nodes give distinct refusals.
 */
export function test_engine_motion_extract_root_keys(): void {
  const clip: IAutoMovieClip = {
    id: "walk",
    name: null,
    duration: 1,
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: "hip", path: "translation" },
        times: [0, 1],
        values: [1, 2, 0, 3, 4, 0],
        interpolation: "linear",
      },
      {
        channel: { kind: "node", node: "hip", path: "rotation" },
        times: [0, 1],
        values: [0, 0, 0, 1, 0, Math.SQRT1_2, 0, Math.SQRT1_2],
        interpolation: "linear",
      },
      {
        channel: { kind: "node", node: "prop", path: "scale" },
        times: [0],
        values: [1, 1, 1],
        interpolation: "step",
      },
    ],
  };
  const split = AutoMovieEngineMotionClip.extractRoot({ clip, node: "hip" });
  if (!split.success) throw new Error(split.fix);
  const residual = split.value.clip.tracks.find(
    ({ channel }) => channel.kind === "node" && channel.path === "translation",
  )!;
  const travel = split.value.travel;
  if (
    ![
      residual.values[3]!,
      residual.values[4]!,
      residual.values[5]!,
      travel.position.x,
      travel.rotation.y,
    ].every((v, i) => nclose(v, [0, 4, 1, 2, Math.SQRT1_2][i]!, 1e-9))
  )
    throw new Error(
      "Root travel and the in-place key do not reproduce the hip.",
    );
  for (const [node, type] of [
    ["absent", "node"],
    ["prop", "track"],
  ]) {
    const result = AutoMovieEngineMotionClip.extractRoot({ clip, node: node! });
    if (result.success || result.type !== type)
      throw new Error("Unexpected extraction admission.");
  }
}
