import { MEASURE as M } from "../authored-measures/MEASURE";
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
    M.less(to[0], from[0]),
    M.less(to[1], from[1]),
    M.less(to[2], from[2]),
  ];
  const level: IStandingBodies.Measure = M.root(M.plus(M.times(x, x), M.times(z, z)));
  const run = leaningFrame(
    M.arctangent(M.over(x, z)),
    M.times(-1, M.arctangent(M.over(y, level))),
  );
  return {
    turns: [
      ...run.turns,
      { axis: "y", degrees: -90 },
      { axis: "x", degrees: out === "up" ? 0 : 180 },
    ],
  };
}
