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
/**
 * The largest miss of a kept stride, degrees of swivel or forearm twist: four
 * times the engine's stated resolution of a swivel
 * (`AutoMovieEngineRomTolerance`), so the knots strode over stay within that
 * resolution of the dense trajectory.
 */
export const TRAJECTORY_SWIVEL_STRIDES_ACCEPT: number = 4 * AutoMovieEngineRomTolerance;
