# src/motion/AutoMovieEngineMotionSuspension.ts#AutoMovieEngineMotionSuspension.prepare

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the behaviours it produces (dive, squat, roll, heave with lag and overshoot), each mode's equation and quasi-static value with its source and sign convention, why gravity's static sag is excluded, how the acceleration is sampled on knots and breaks and why each interval's line is read at its quarter points, the exact per-interval solution and its source, the states before `from` and after `to`, and each refusal.

## @evidence contracts/development/implementation.md#principled-implementation

Each mode is a damped harmonic oscillator about its quasi-static value, the pitch and roll gradients of Milliken and Milliken times the acceleration in standard g, and heave driven by `−a_y`. The drive is piecewise linear on knots at most `step` apart with every declared break a knot, and each interval's line is fitted through reads at a quarter and three quarters of its length, so a drive that jumps at a break is never read across the jump. Each interval is advanced by the oscillator's exact triangle-hold response (Franklin, Powell and Workman 1998), the same `dampedOscillator` the secondary chains use, so the knot spacing adds no integration error and no drift or instability. The body starts settled at its quasi-static value, holds that state before `from`, and settles under the drive held at its last value after `to`. Invalid intervals, steps, frequencies and damping ratios are refused with a reason.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation reads the acceleration twice per interval and advances the three modes once per interval in time order, keeping one state per knot. A sample is one binary search over the knots and one closed-form advance per mode from the nearest earlier knot, so reads cost the same at any second and in any order.

# src/motion/AutoMovieEngineMotionSuspension.ts#AutoMovieEngineMotionSuspension.STEP

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states that it is the longest default knot spacing, in seconds.
