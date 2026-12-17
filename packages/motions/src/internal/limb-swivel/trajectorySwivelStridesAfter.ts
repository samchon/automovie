import { TRAJECTORY_SWIVEL_STRIDES_ACCEPT } from "./TRAJECTORY_SWIVEL_STRIDES_ACCEPT";

/**
 * The stride after one of `m` grid frames that missed its prediction by
 * `miss` degrees: Hairer, Norsett and Wanner's step-size rule for the
 * secant's second-order error, grown at most `GROWTH` times, not grown
 * right after a refusal, and shrunk by the same rule when refused. At least
 * one frame.
 * Parameter m: The stride just tried, grid frames.
 * Parameter miss: Its miss, degrees; infinite where it cannot stand.
 * Parameter refused: Whether a stride was refused just before, or this one
 * is being refused.
 * Returns: The next stride, grid frames.
 */
export function trajectorySwivelStridesAfter(
  m: number,
  miss: number,
  refused: boolean,
): number {
  const most: number = refused ? 1 : TRAJECTORY_SWIVEL_STRIDES_GROWTH;
  const factor: number =
    miss === 0
      ? most
      : Math.min(
          most,
          TRAJECTORY_SWIVEL_STRIDES_SAFETY * Math.sqrt(TRAJECTORY_SWIVEL_STRIDES_ACCEPT / miss),
        );
  return Math.max(1, Math.floor(m * factor));
}

/**
 * The controller's safety factor, which keeps the next stride's expected miss
 * under the bound: Hairer, Norsett and Wanner's `fac` = 0.9 (1993, section
 * II.4), SciPy's `SAFETY` (v1.13.0, `scipy/integrate/_ivp/rk.py`, line 8).
 */
const TRAJECTORY_SWIVEL_STRIDES_SAFETY: number = 0.9;

/**
 * The most one stride grows over the stride before it: Hairer, Norsett and
 * Wanner's `facmax`, which they keep between 1.5 and 5 (1993, section II.4);
 * the least there that grows a stride of one grid frame at all, since a
 * stride is a whole number of frames.
 */
const TRAJECTORY_SWIVEL_STRIDES_GROWTH: number = 2;
