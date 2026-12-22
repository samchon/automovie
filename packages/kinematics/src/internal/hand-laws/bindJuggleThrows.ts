import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { prepareLaunch } from "../projectile-flight/prepareLaunch";
import type { IJuggleThrow } from "./IJuggleThrow";

/**
 * Bind the throws of a juggled pattern to the solved hands that release them.
 *
 * @returns The releases, each with the film second at which a hand takes the prop again.
 */
export function bindJuggleThrows(
  throws: readonly IJuggleThrow[],
  reader: Reader,
): IAutoMovieResult<Parameters<typeof prepareLaunch>[0][], IAutoMovieCompilerFinding, null> {
  const releases: Parameters<typeof prepareLaunch>[0][] = [];
  for (const { row, prop, side, time, duration, point, caught } of throws) {
    const frame: ReturnType<Reader["prop"]> = reader.prop(prop, { filmSecond: time, side: "left" });
    if (!frame.success) return motionFailure("motion.juggle", "reference", prop, "a measured left limit of the prop",
      frame.errors[0]!.reason, row.occurrence.path);
    releases.push({ row, prop, time, frame: frame.value, ...(caught && { caught: time + duration }), props: {
      sides: [side],
      aim: { type: "target", duration, tolerance: 0,
        target: { type: "world", transform: { position: point, rotation: Q.identity() } } },
    } });
  }
  return { success: true, value: releases };
}
