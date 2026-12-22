import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IStage } from "../performance/IStage";
import { refuseAction } from "../performance/refuseAction";
import type { prepareLaunch } from "../projectile-flight/prepareLaunch";
import type { IJuggleThrow } from "./IJuggleThrow";

/**
 * Bind the throws of a juggled pattern to the solved hands that release them.
 *
 * A pattern with one throw that cannot be read is refused as a whole.
 *
 * @returns The releases, each with the film second at which a hand takes the prop again.
 */
export function bindJuggleThrows(
  throws: readonly IJuggleThrow[],
  reader: Reader,
): IStage<Parameters<typeof prepareLaunch>[0][]> {
  const releases: Parameters<typeof prepareLaunch>[0][] = [];
  const refused = new Map<Reader.IAction, IAutoMovieCompilerFinding[]>();
  for (const { row, prop, side, time, duration, point, caught } of throws) {
    const frame: ReturnType<Reader["prop"]> = reader.prop(prop, { filmSecond: time, side: "left" });
    if (!frame.success) {
      refused.set(row, [...refused.get(row) ?? [], ...motionFailure("motion.juggle", "reference", prop,
        "a measured left limit of the prop", frame.errors[0]!.reason, row.occurrence.path).errors]);
      continue;
    }
    releases.push({ row, prop, time, frame: frame.value, ...(caught && { caught: time + duration }), props: {
      sides: [side],
      aim: { type: "target", duration, tolerance: 0,
        target: { type: "world", transform: { position: point, rotation: Q.identity() } } },
    } });
  }
  return { value: releases.filter(({ row }) => !refused.has(row)),
    refusals: [...refused].map(([row, errors]) => refuseAction(row, errors)) };
}
