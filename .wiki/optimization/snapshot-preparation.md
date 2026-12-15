# Preparing two-handed presentation

## Evidence and limits

At `70e51b568f`, [website job 152158947944](https://github.com/samchon/automovie/actions/runs/49431912191/job/152158947944) timed out on `snapshot:0`, `snapshot:1` and `snapshot:3` at 300 seconds. The final 20 seconds of CPU samples attributed 79.9% and 79.4% in two cases to final placement preparing presentation again. In the third, 76.9% could only be attributed to placement. Garbage collection accounted for 20.1–23.1% in the same samples and cannot be added to those shares. These tails cannot establish whole-run cost or predict savings. The [motion profile](https://github.com/samchon/automovie/actions/runs/49431912258) also hit its separate 120-second limit on `snapshot:1` and `snapshot:3`.

## Reuse boundaries

[MuJoCo's mj_forwardSkip](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_forward.c#L2628-L2652), inspected in the local contributions checkout at `da8449a12f4c`, lets a caller retain the position stage when only downstream inputs change. The analogous boundary here is one presentation attempt with one base, clock, world target, posture and roll. A camera aimed at another actor may need a different wrist after placement. Never reuse a pose across placements or rolls.

Prepare the leading arm once and fit the opposite hand against its actual trajectory. For a single full-span carry without tracking or wrist attitude correction, retain the bound writers only after successful admission. The support solver reads the moving lead and tool throughout its own span. It still checks grip closure, clearance and trajectory speed. The composer then rebuilds channel order, contacts and placement readers for both arms. A reach or rule refusal at combined admission retries the original full solve on the same roll before the roll search advances. Other refusals propagate. Dependent trajectories keep the original planning path.

At each support station, rotating the grip around its axis depends on the station and turn alone. Build the ordered turn frames once and apply each tilt to those frames in the original tilt-major order. With nine tilts and all five stations, this changes 9 × (13 + 4 × 25) turn evaluations to 113. Every tilted candidate still goes through the original selection rules. Stop after the first successful station.

## Verification

When the support refuses, the lead remains playable. Its deferred placement closes over the original plan, so clearing events on the preview alone let the contact reappear. Apply the same event and decisive-contact removal to the placed plan or its usable prefix. The regression settles a bound lead and checks the retained posture, original refusal, placement warning and empty event list. This path awaits batch execution.

The staged presentation regression supplies a different forearm trajectory on each solve. A fixed lead must bind once, while a tracked lead must solve again. A reach or rule refusal at placement retries the same roll once with the original primitives. The successful retry keeps the lead and support warnings in order and drops the failed placement's warning. A parameter refusal stops immediately. A refused support leaves the leading preview without events. The test uses the production composer with synthetic arm trajectories, so it isolates reuse from inverse kinematics and cannot establish physical clearance.

The composer tests count preparations and exercise both lead sides, placement refusal, channel overlap and reverse reads. The station tests check ordered turn angles, frame identity within each station and isolation after moving the target. These tests await batch execution. Integrated verification must still cover moving subjects, lens aim, both hands, coupled collision and fallback cases, the website job and the motion profile. No post-change timing or visual result is available yet.
