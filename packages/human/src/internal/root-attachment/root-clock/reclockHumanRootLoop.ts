import { AutoMovieEngineSplineCurve } from "@automovie/engine";
import type { IAutoMovieConstructionPortLoop } from "@automovie/interface";

import type { IHumanRootPhaseClock } from "./IHumanRootPhaseClock";
import type { IHumanRootReclock } from "./IHumanRootReclock";
import { humanRootClockTurn } from "./humanRootClockTurn";
import { prepareHumanRootPhaseClock } from "./prepareHumanRootPhaseClock";
import { unwrapHumanRootPhases } from "./unwrapHumanRootPhases";

/**
 * Reclock around the original pole; positive radial coefficients and monotone
 * angular clock are admitted.
 */
export function reclockHumanRootLoop(
  loop: IAutoMovieConstructionPortLoop,
  addresses: readonly (readonly [number, number])[],
): IHumanRootReclock {
  const angles: number[] = unwrapHumanRootPhases(
    addresses.map(([s, phase]: readonly [number, number]): number =>
      Math.atan2(
        (phase - loop.centre.phase) /
          (loop.sense * loop.semi.phaseRadians),
        (s - loop.centre.station * 1000) /
          (loop.semi.stationMetres * 1000),
      ),
    ),
    "parent radial clock",
  );
  const values: [number, number][] = addresses.map(
    ([s, phase]: readonly [number, number], k: number): [number, number] => [
      Math.hypot(
        (s - loop.centre.station * 1000) /
          (loop.semi.stationMetres * 1000),
        (phase - loop.centre.phase) /
          (loop.sense * loop.semi.phaseRadians),
      ),
      angles[k]!,
    ],
  );
  const coefficients: number[] = AutoMovieEngineSplineCurve.interpolate(
    values.map(([r, angle]: [number, number]): [number, number] => [
      r,
      angle,
    ]),
  );
  if (
    !coefficients
      .slice(0, values.length)
      .every((value: number): boolean => Math.abs(value) !== Infinity && value > 0)
  )
    throw new Error(
      "parent original pole has no certified positive radial graph",
    );
  const curve: IHumanRootPhaseClock = prepareHumanRootPhaseClock(values, 1, "parent radial clock");
  const clocks: number[] = values.map(
    (_: [number, number], k: number): number =>
      curve.clock((humanRootClockTurn * k) / values.length),
  );
  return {
    loop: {
      ...loop,
      shape: clocks.map((c: number): number => curve.at(c)[0]),
    },
    clocks,
  };
}
