import type { IAutoMovieMotionHumanForce } from "@automovie/interface";

/*
 * The centre's state along a constant pull from rest at `t` seconds: the
 * offset `a (cosh ωt - 1)` with `a = F / M ω²`, the speed and the
 * extrapolated offset; negative seconds read the rest state.
 */
export function prepareHumanForceExchangeDrawn(
  props: Omit<IAutoMovieMotionHumanForce.IDrawnProps, "seconds">,
): (t: number) => IAutoMovieMotionHumanForce.IDrawnResult {
  const w: number = props.frequency;
  const a: number = props.force / (props.mass * w * w);
  const fastest: number = a * w;
  return (t: number): IAutoMovieMotionHumanForce.IDrawnResult => {
    const angle: number = w * Math.max(0, t);
    const offset: number = a * (Math.cosh(angle) - 1);
    const speed: number = fastest * Math.sinh(angle);
    return { offset, speed, extrapolated: offset + speed / w };
  };
}
