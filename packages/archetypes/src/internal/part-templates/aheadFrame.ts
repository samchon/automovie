import { MEASURE } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "./IStandingBodies";
import { leaningFrame } from "./leaningFrame";

/**
 * The frame of something held that runs from one point to another one ahead of it: `+X` along
 * the run and `+Y` as near to straight up, or down, as the run allows.
 *
 * @param from A point.
 * @param to Another one that lies farther toward `+Z`.
 * @param out The side a palm closes from.
 */
export function aheadFrame(
  from: IStandingBodies.Point,
  to: IStandingBodies.Point,
  out: "up" | "down" = "up",
): IStandingBodies.ITurns {
  const [x, y, z] = [
    MEASURE.less(to[0], from[0]),
    MEASURE.less(to[1], from[1]),
    MEASURE.less(to[2], from[2]),
  ];
  const level: IStandingBodies.Measure = MEASURE.root(MEASURE.plus(MEASURE.times(x, x), MEASURE.times(z, z)));
  const run = leaningFrame(
    MEASURE.arctangent(MEASURE.over(x, z)),
    MEASURE.times(-1, MEASURE.arctangent(MEASURE.over(y, level))),
  );
  return {
    turns: [
      ...run.turns,
      { axis: "y", degrees: -90 },
      { axis: "x", degrees: out === "up" ? 0 : 180 },
    ],
  };
}
