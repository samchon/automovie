import type { IAutoMovieRigCouplingSwing } from "@automovie/interface";

import type { IHumanJointFollow } from "../humanoid-rom/IHumanJointFollow";
import { ROW_MISS } from "./ROW_MISS";

/**
 * The turn of a girdle by the angle of the arm beside the girdle itself.
 *
 * The law states the turn `t` at a raise `e` that counts from the chest. An arm that is raised to
 * the side then stands at `e - t` beside the girdle, so the rows state `t` there. Ahead the girdle
 * turns across the raise and the angle beside it is another one: in the middle between level and
 * overhead the girdle of the rig turns some two degrees more than the law, and at both ends as much.
 *
 * Because `t(x) = share * x^2 / (x + ease)` has strictly decreasing second derivative
 * `t''(x) = 2 * share * ease^2 / (x + ease)^3` on `x >= 0`, the exact chord-error bound
 * `h^2 * t''(x) / 8 <= miss` places each next knot directly without recursive subdivision.
 */
export function girdleRows(
  follow: IHumanJointFollow,
  observe?: () => void,
): readonly IAutoMovieRigCouplingSwing.IRow[] {
  // A miss of the turn also moves the angle beside the girdle, which is steeper by this much.
  const miss: number = ROW_MISS * (1 - follow.share);
  const law = (raise: number): number => {
    observe?.();
    const over: number = Math.max(0, raise - follow.after);
    return (follow.share * over * over) / (over + follow.ease);
  };
  const start: number = Math.max(0, follow.after);
  const rows: IAutoMovieRigCouplingSwing.IRow[] = follow.after > 0
    ? [{ angle: 0, follower: 0 }]
    : [];
  const push = (raise: number): void => {
    const value: number = law(raise);
    rows.push({ angle: raise - value, follower: value });
  };
  push(start);
  if (start >= 180) return rows;
  if (follow.share <= 0 || follow.ease <= 0 || miss <= 0) {
    push(180);
    return rows;
  }
  const scale: number = (4 * miss) / (follow.share * follow.ease * follow.ease);
  let at: number = start;
  while (at < 180) {
    const shifted: number = at - follow.after + follow.ease;
    const step: number = Math.max(
      miss,
      Math.sqrt(scale * shifted * shifted * shifted),
    );
    at = Math.min(180, at + step);
    push(at);
  }
  return rows;
}
