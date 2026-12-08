import type { IAutoMovieMotionOscillator } from "@automovie/interface";

import type { AutoMovieEngineMotionOscillator } from "../../motion/AutoMovieEngineMotionOscillator";
import { oscillatorPrepareAdvance } from "./oscillatorPrepareAdvance";

/**
 * Prepare a single critically damped support mode from an arriving velocity.
 */
export function oscillatorPrepareSupport(props: AutoMovieEngineMotionOscillator.ISupport): AutoMovieEngineMotionOscillator.ISupportSuccess | AutoMovieEngineMotionOscillator.ISupportFailure {
  const { frequency, speed, acceleration, travel } = props;
  if (frequency <= 0 || speed < 0 || acceleration <= 0 || travel <= 0)
    return { success: false, type: "parameter" };
  const w: number = 2 * Math.PI * frequency;
  const settledDepth: number = acceleration / w / w;
  const rateScale: number = acceleration / w;
  const excess: number = speed / rateScale - 1;
  // With s = w*t, x/xStatic = 1 + (excess*s - 1)*exp(-s).
  // The derivative vanishes at 1 + 1/excess when there is an overshoot.
  const peak: number = excess <= 0
    ? settledDepth
    : settledDepth * (1 + excess * Math.exp(-1 - 1 / excess));
  if (peak > travel) return { success: false, type: "travel" };
  // In units of the static load, the minimum reaction after overshoot is
  // 1 - excess*exp(-3 - 1/excess). Without overshoot it stays compressive.
  if (excess > 0 && excess * Math.exp(-3 - 1 / excess) > 1)
    return { success: false, type: "separation" };
  const read: (t: number) => IAutoMovieMotionOscillator.IState = oscillatorPrepareAdvance(
    {
      frequency,
      damping: 1,
      state: {
        value: { x: -settledDepth, y: 0, z: 0 },
        rate: { x: speed, y: 0, z: 0 },
      },
    },
  );
  return {
    success: true,
    peak,
    settledDepth,
    at: (t: number): AutoMovieEngineMotionOscillator.ISupportSample => {
      if (t === Infinity) return { depth: settledDepth, speed: 0 };
      const state: IAutoMovieMotionOscillator.IState = read(t);
      return { depth: settledDepth + state.value.x, speed: state.rate.x };
    },
  };
}
