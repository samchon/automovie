import type { IAutoMovieMotionHumanForce } from "@automovie/interface";

/*
 * The centre's state along a constant pull from rest at `t` seconds: the
 * offset `a (cosh ωt - 1)` with `a = F / M ω²`, the speed and the
 * extrapolated offset; negative seconds read the rest state.
 */
export function humanForceExchangeDrawn(
  props: IAutoMovieMotionHumanForce.IDrawnProps,
): IAutoMovieMotionHumanForce.IDrawnResult {
  const w: number = props.frequency;
  const a: number = props.force / (props.mass * w * w);
  const phase: number = w * Math.max(0, props.seconds);
  const offset: number = a * (Math.cosh(phase) - 1);
  const speed: number = a * w * Math.sinh(phase);
  return { offset, speed, extrapolated: offset + speed / w };
}
