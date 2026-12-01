import { AutoMovieEngineRomTolerance } from "@automovie/engine";

/*
 * The step-size control a swivel trajectory strides its knots by: the display's
 * arm swivel trajectory (`trajectoryLimbSwivels.swivels`) and a plan's leg chain
 * (`readHumanSegmentLegs.chain`). A knot a stride of m grid frames ahead is
 * fitted continuing the last knot fitted across those m frames
 * (`IAutoMovieSwivelNear.steps`), and stands where every swivel lands within
 * `ACCEPT` of the line through the last two knots fitted; the knots strode over
 * lie on the line between the stride's ends.
 *
 * The bound is the engine's stated resolution of a swivel
 * (`AutoMovieEngineRomTolerance`). Where the swivel is locally quadratic in
 * time over a stride, the local error model of step-size control (Hairer,
 * Norsett and Wanner 1993, "Solving Ordinary Differential Equations I",
 * section II.4), a stride of m frames after two fitted knots d frames apart
 * misses the line through them by |c| m (m + d) at its far knot, while the
 * chord between its ends misses the path by at most |c| m^2 / 4, at its
 * middle: m / (4 (m + d)) of the far miss, under a quarter. So a far miss
 * within four times the resolution keeps every knot strode over within the
 * resolution of the dense trajectory.
 *
 * The next stride is the controller's (Hairer, Norsett and Wanner, section
 * II.4, as SciPy's `RungeKutta._step_impl` applies it: v1.13.0,
 * `scipy/integrate/_ivp/rk.py`, lines 149-165).
 */
/*
 * The largest miss of a kept stride, degrees of swivel or forearm twist: four
 * times the engine's stated resolution of a swivel
 * (`AutoMovieEngineRomTolerance`), so the knots strode over stay within that
 * resolution of the dense trajectory.
 */
export const TRAJECTORY_SWIVEL_STRIDES_ACCEPT: number = 4 * AutoMovieEngineRomTolerance;

/*
 * The controller's safety factor, which keeps the next stride's expected miss
 * under the bound: Hairer, Norsett and Wanner's `fac` = 0.9 (1993, section
 * II.4), SciPy's `SAFETY` (v1.13.0, `scipy/integrate/_ivp/rk.py`, line 8).
 */
export const TRAJECTORY_SWIVEL_STRIDES_SAFETY: number = 0.9;

/*
 * The most one stride grows over the stride before it: Hairer, Norsett and
 * Wanner's `facmax`, which they keep between 1.5 and 5 (1993, section II.4);
 * the least there that grows a stride of one grid frame at all, since a
 * stride is a whole number of frames.
 */
export const TRAJECTORY_SWIVEL_STRIDES_GROWTH: number = 2;

/*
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
export function trajectorySwivelStridesAfter(m: number, miss: number, refused: boolean): number {
  const most: number = refused ? 1 : TRAJECTORY_SWIVEL_STRIDES_GROWTH;
  const factor: number =
    miss === 0 ? most : Math.min(most, TRAJECTORY_SWIVEL_STRIDES_SAFETY * Math.sqrt(TRAJECTORY_SWIVEL_STRIDES_ACCEPT / miss));
  return Math.max(1, Math.floor(m * factor));
}
