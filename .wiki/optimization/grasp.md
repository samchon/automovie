# Grasp selection and prop handoffs

This note covers [#5135](https://github.com/samchon/automovie/issues/5135)
and [#5132](https://github.com/samchon/automovie/issues/5132) in
[PR #5159](https://github.com/samchon/automovie/pull/5159).

## What the profile establishes

The [motion profile](https://github.com/samchon/automovie/actions/runs/49350451597)
at PR head `546d5aa0c1` recorded merge revision `83fbbb1132` in artifact
`16789362985`. Among slow complete takes, 35 containing a pickup and no
seated ride spent 452.08 seconds in preparation together. Preparation also
includes other actions, setup and display readers. The artifact gives no
per-function cost or estimate of savings from changing grasp selection.
The [scene job](https://github.com/samchon/automovie/actions/runs/49350451747/job/151869985870)
records the first refusal per take. A missing pass anchor can follow an
earlier failed catch. The local investigation baseline was `198d0c78c6`.

## Fit one unchanged placement once

The fixed-posture search builds the turned target once per turn and the
wrist once per tilt. The declared grasp, shoulder-facing subset, reachable
subset and complete list retain the same placement objects. An opt-in weak
map belongs to one search reader for one body, side, posture and elbow
hint. Its values contain the initial fit and preference. Releasing the
reader or the placements ends reuse. Each pass still applies its own
admission, stable tie order, stroke and required measure. Digit completion
still runs on the winner. A new posture gets a new reader. General goal
callbacks retain immediate fitting.

On a stationary acquisition retry, pinning the original closure leaves
the later rigid targets unchanged. Reuse those stages and run the arm
and displayed contact checks again. A different wrist still rebuilds the
carry. The three intermediate self-contact observations have different
poses and remain separate.

Two local upstream sources informed this boundary. In
[ozz-animation at 744eb9d99f60](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc#L587-L602),
`SamplingJob::Context::Step` invalidates prior selection when the animation
changes. In [MuJoCo at da8449a12f4c](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_forward.c#L2628-L2652),
`mj_forwardSkip` separates dependent stages. A local fit map costs memory
for overlapping candidates but avoids seeking through shared mutable state
when evaluating another body, seed or time.

## Keep the material contact through the action

| Observation in the previous job | Change and remaining check |
| --- | --- |
| The cart's left wrist missed by 5.4 degrees. | Rank each hand through the bar's prepared frames and the walking body's actual postures. This adds candidate fits. Check both hands at every key with their original contact freedoms and 5 degree limit. |
| The wrench missed by 63.79 degrees and the laundry exceeded the bearing angle at 0.55 s. | Let a taking hand read the next playing's declared demands. Bind the tool site to the posed fastener at entry, halfway and exit, and the bundle's bearing site to the receiver. These poses guide ranking. The actual action owns the final full stroke and support checks. A walk between actions can change the shoulder relative to the receiver. |
| The spoon missed its mark by 43.7 mm. | Read heading from the right axis when forward is vertical. Keep the prop origin as the primary contact through opening and retain the wrist and attitude bounds. Check the displayed mark at placement and release. |
| The ball misses included 15.409 and 41.302 mm, then missing possession and an absent pass cue. | Aim timed flights at the receiving hands. Each catch declares two-hand custody and shares its sender's flight duration. Verify contact, launch and the second pass in order. |
| Shorter reaches failed at the tennis bench, the touchline and the guitar. | Allow a stationary single power-grip sphere to use a whole-body trajectory after a failed direct reach. Check its displayed digit path. Move the football within the thrower's stoop. Approach strings on a mounted instrument from each shoulder while keeping thigh support and note contacts. |
| The cook's forearm entered the spine, the washer approach crossed the chest and the carried shoe crossed the thigh. | Stage the pan and tray on the working side, stand between the basket and the closed handle and sit before picking up the shoe. Inspect the initial pose and the entire sweep in each case. |

## Verification still required

The new regressions cover overlapping lists with no accepted wrist, ties,
changed stroke keys, reader lifetime, vertical heading, the laid origin
and projected wrench frames. During batch verification compare the full
pose, selected wrist, contact windows, warning order and first refusal time
across stock bodies and seeds. Check the fixed and moving branches, a
failed alternative followed by the original grip, digit goals and authored
uses. Run the complete scene checks before attributing any improvement to
this change. No tests, renders, measurements or CI runs were started during
implementation.
