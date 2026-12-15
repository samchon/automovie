# Prepare motion curves once

The [motion profile](https://github.com/samchon/automovie/actions/runs/49431912258/artifacts/16828994555) for PR head `70e51b568f` recorded merge revision `e4559efd5d`. Its 865 completed rows spent 1,839.51 s preparing, 137.91 s sampling and 4.46 s packing. The 28-action `scene:meeting:0` spent 7,548.33 ms preparing and 429.68 ms sampling 480 frames. Neither this profile nor the [unit run](https://github.com/samchon/automovie/actions/runs/49431912189/artifacts/16830234362) isolates curve compilation. Both workflows failed overall.

## Compile the admitted keys

The [curve encoder](../../packages/motions/src/internal/prepared-tracks/prepareHumanCurve.ts) used four or six equally spaced samples per component to recover a polynomial that the core had already prepared. Adding tiny time offsets to a large start time can collapse distinct samples onto the same second. Instead read each admitted key value once, including any angular unwrapping. Use the departure rate at the start and the arrival rate at the end. An impact can give the next segment a different departure rate.

For a cubic of duration `h` seconds, set `s = (y1 - y0) / h` and `q = (v0 + v1 - 2s) / h`. The ascending coefficients in local seconds are `[y0, v0, (s - v0) / h - q, q / h]`. [SciPy CubicHermiteSpline](https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/interpolate/_cubic.py#L146-L153) constructs the same cubic from endpoint data. Use the minimum-jerk quintic between consecutive stops, keeping the absolute root's displacement calculation independent of a constant translation. Relative quaternion logarithms and arbitrary callbacks still require their own sampled representation.

## Share the prepared inputs

Keep [pose range checks](../../packages/motions/src/internal/pose/poseKeysResult.ts) on every authored coordinate. Assemble tracks only for selected channels and read each selected joint's original three coordinate indices. A whole-body rotation can move the root around a pivot, so reuse root coordinates only when they remain in the authored frame. Prepare the [grip weight](../../packages/motions/src/internal/grip/digitTracks.ts) once for all fingers in the same grip. Allocate fresh prepared data for the next grip.

[ozz-animation](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc#L478-L515) separates channel decompression from interpolation. AutoMovie supports random reads without a mutable playback cursor. Seek to the active interval and evaluate in local seconds, as [Ruckig](https://github.com/pantor/ruckig/blob/14c9814ff00e683daa3877028b422411d2264653/include/ruckig/trajectory.hpp#L73-L136) does for constant jerk.

## Limit physical integration

[Free flight](../../packages/core/src/internal/motion-ballistic/prepareFree.ts) and [linear damping](../../packages/core/src/internal/secondary-motion/damped-oscillator/prepareDampedOscillator.ts) already use closed forms. Keep integration for history-dependent responses over their active intervals. A moving contact still needs its live frame. Two clear endpoints alone cannot certify clearance throughout a segment.

## Verification

Compare equal accepted cases by composition digest, frame rate and frame count. Track refusals, timeouts, preparation and sampling separately. Check endpoint values, one-sided rates, joint limits, contacts, rejected keys, unrequested channels and shuffled reads. Polynomial evaluation and the core's Bernstein evaluation can round differently near a limit. No speedup or runtime parity has been measured for this change.
