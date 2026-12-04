import type { IAutoMovieHumanLimbFrame, IAutoMovieLoftChain, IAutoMovieLoftSectionFrame } from "@automovie/interface";

import { controls } from "./controls";

export function layer(
  here: IAutoMovieHumanLimbFrame.ISample,
  before: IAutoMovieHumanLimbFrame.ISample,
  after: IAutoMovieHumanLimbFrame.ISample,
  order: number,
): IAutoMovieLoftChain.ILayer {
  const h: ReturnType<typeof controls> = controls(here, order);
  const a: ReturnType<typeof controls> = controls(before, order);
  const b: ReturnType<typeof controls> = controls(after, order);
  const span: number = after.station - before.station;
  function slope(lo: readonly number[], hi: readonly number[]): number[] {
    return lo.map((v: number, i: number): number => (hi[i]! - v) / span);
  }
  function flat(f: IAutoMovieLoftSectionFrame): number[] {
    return [...f.origin, ...f.u, ...f.v];
  }
  const d: number[] = slope(flat(before.frame), flat(after.frame));
  return {
    y: here.station,
    frame: here.frame,
    frameSlopes: {
      origin: [d[0]!, d[1]!, d[2]!],
      u: [d[3]!, d[4]!, d[5]!],
      v: [d[6]!, d[7]!, d[8]!],
    },
    coefficients: h.coefficients,
    slopes: slope(a.coefficients, b.coefficients),
    lift: h.lift,
    liftSlopes: slope(a.lift, b.lift),
  };
}
