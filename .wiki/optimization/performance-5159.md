# Motion, tests and human skin in PR #5159

[PR #5159](https://github.com/samchon/automovie/pull/5159) combines motion, tests and [human skin preparation](https://github.com/samchon/automovie/pull/5160) on `perf/motion-production`. Reduce preparation cost first so the next stabilization round can exercise more cases. Keep the same seeds, deadlines and acceptance limits. Use `bb709b98b4` as the comparison point for this batch.

## Motion results

The [report on `bb709b98b4`](https://github.com/samchon/automovie/actions/runs/49462658798/job/152267694343) checked merge `a45534a950`. All 16 shards contributed [1,093 distinct cases](https://github.com/samchon/automovie/actions/runs/49462658798/artifacts/16843656884). Only 860 met budget. Another 28 completed over budget, 196 refused and nine timed out during preparation.

Use the 667 matched cases to compare preparation. The [earlier run](https://github.com/samchon/automovie/actions/runs/49460209083) lost [shard 8 during installation](motion-profile.md), leaving 1,025 IDs in common. Of the 816 cases that completed in both runs, 112 lacked a composition digest and 37 changed duration.

| Selection | Cases | `83e98ebbdf` | `bb709b98b4` | Change in summed preparation |
| --- | ---: | ---: | ---: | ---: |
| Same ID, digest, duration and frame count | 667 | 1,430.91 s | 1,314.68 s | −8.12% |
| All IDs completed in both runs | 816 | 1,689.35 s | 1,532.32 s | −9.30% |

These totals span parallel workers. Each revision ran once, so runner variation remains unknown. Track refusals and timeouts separately to avoid crediting an earlier exit as a faster solution.

All 28 slow cases met the mean frame budget. With sampling unchanged, their individual film budgets require at least 115.16 s of combined preparation savings. The [profile guide](../ci/motion-profiles.md#pr-5159-preparation-costs) explains how to compare those costs with the placement records introduced in `33c6ba0a3b`. The baseline lacks those records.

### Changes since the motion report

The 667-case comparison predates these changes. On the next run, compare preparation and sampling separately for matching inputs. For refusals, compare the complete diagnostic sequence before attributing a time change to the solver.

| Path | Local changes | Check against the baseline |
| --- | --- | --- |
| [Grip search](motion-grasp-search.md) | `bf85f6f1d0` and `09c776d13c` defer candidate fits and resume rejected carry searches. | Check tie order and calls to the wrist callback in expanded searches. |
| [Limb targets](motion-limb-evaluation.md) | `e61ff568ca` retains two alternating projections. `5d467b33bd` preserves the first fixed-target diagnostic and isolates returned poses. | Count projections for repeated targets and check that edits to a returned pose leave the next sample unchanged. |
| [Arm trajectories](motion-trajectory.md) | `79533424a5` and `d9fe466130` share knot calculations and partner placements across trials. | Check placement changes and warning delivery when a reader changes between trials. |
| [Schedules and support](motion-schedule.md) | `7c7dec50cd` indexes schedule demands. `ed27e1011b` skips unused rotation rows in height queries. | Check boundary times and signed residuals. |
| [Retargeting and cameras](core-track-evaluation.md) | `45ee0e23eb` restricts hand queries to contact intervals and camera reads to selected tracks. | Check overlapping contacts, callback order and shared clock reads. |

### Website CPU samples

The [website bake on `83e98ebbdf`](https://github.com/samchon/automovie/actions/runs/49460209138/job/152255114480) stopped after dispatching 196 of 359 jobs. The samples below cover the last 20 seconds of each timed-out job. A caller's share includes its callees. Use these shares to select work for inspection. They cannot predict time savings across a whole take.

| Scene | Website CPU samples at 12 fps | Profile take 0 at 24 fps on `bb709b98b4` |
| --- | --- | --- |
| `snapshot` | Arm planning 77.7% | Refused after 82.4 s with a 111.6 mm target error |
| `stage-slap` | Contact 74.4%, garbage collection 25.6% | Timed out |
| `chokehold` | Arm reach retries 81.6% | Timed out |
| `sled-and-carry` | Expanded grip search 82.2% | Timed out |
| `workshop` | Expanded grip search 82.3% | Refused after 94.6 s with a handle mismatch |

In the full profile, all four `stage-slap` variants, three `chokehold` variants and two `sled-and-carry` variants reached 120 s. Trace [grip search](motion-methods-survey.md#grip-search), [arm candidates](motion-arm-candidates.md) and [partner evaluation](motion-source-survey.md#share-the-fixed-parts-of-partner-evaluation) before attributing the elapsed time to the first reported error.

### Earlier motion runs

The first combined head `546d5aa0c1` failed its [motion profile](motion-5132.md) and [test run](https://github.com/samchon/automovie/actions/runs/49350451626). See [shared motion primitives](motion-primitives.md) for the `70e51b568f` stage totals.

The [report for `0d8b3aeaf3`](https://github.com/samchon/automovie/actions/runs/49385631634/job/152002103575) failed with all 1,093 indices present. The [profile](https://github.com/samchon/automovie/actions/runs/49385631634/artifacts/16807287293) records checkout `f0935707cc`. All IDs and composition digests match the run on `4b917337d5`. Of 921 takes within budget, nine were previously slow. Of 60 slow takes, eight previously met budget.

The same 111 takes refused. The first refusal concerned reach in 101 cases, a participant in nine and a parameter in one. Inspect the first refusal before tracing dependent cues. Preparation again timed out at 120 s for `scene:chokehold:3`. The `sled-and-carry` variants 0 and 1 and all four `workshop` variants spent 59 to 80 s preparing and under 1.6 ms per frame sampling.

The [website job on `0d8b3aeaf3`](https://github.com/samchon/automovie/actions/runs/49385631640/job/151995795924) ran all 359 bake jobs. It produced 329 takes, refused 28 scenes and timed out twice during computation. The [scene check](../../website/build/scenes.ts) read 210 bake verdicts and ran 489 takes and six probes without a timeout. Of 705 jobs, 589 passed. All 99 website unit tests passed.

Match failures by scene and [take index](../../gallery/src/scenes/data/SceneTakes.ts). The 116 failed scene checks include all 111 profile refusals with identical first messages. Of the 101 reach failures, 34 first name a region, 24 a numbered key goal and 15 a target. All nine participant failures name missing or unplaced anchors. Check the producing actions before editing the dependent cues. The parameter failure is a sharp turn in `stage-brawl:2` at 0.577 s.

| Take | What the longer scene check revealed |
| --- | --- |
| `workshop:0` | The bake timed out at 120 s. The scene check passed in 134.9 s. |
| `a-motorcycle-ride:0` | The bake timed out at 120 s. After 158.3 s the scene check reported 106.8 mm of overlap between the rider's right thigh and hand during `everydaySit`. This refusal also appears in the profile. |
| `chokehold:3` | The profile timed out. After 236.6 s the scene check reported a 123.4 mm surface miss on Xia's `poke` at 0.697 s. The right index finger swept 17.5 mm into the chest. |

All four `farewell` takes met the [profile budget](../../website/build/profileServe.ts) and failed the [post-playback checks](../../gallery/src/checks/checkFarewellScene.ts). Compare the [authored poses and timing](../../gallery/src/scenes/data/SCENES_DAILY.ts#L510-L621) against the displayed bones and segment ends. Each assertion stops its take at the first failure.

| Take index | First failed assertion |
| --- | --- |
| 0 | Uli's right forearm penetrated Val's hips by 101.5 mm at 22.417 s. The bake already recorded this verdict. |
| 1 | The film end differed from the end of Tia's `trudge` by at least 1 ns. Check Uli's shoulder pat and comfort timing relative to Val's `farewell-heart` anchor. |
| 2 | Val's head penetrated Tia's neck by 12.6 mm at 2.792 s. |
| 3 | Uli's left thigh penetrated Val's hips by 48.5 mm at 23.958 s. |

For PR head `4b917337d5`, the [combined profile](https://github.com/samchon/automovie/actions/runs/49369132089/artifacts/16800325590) contains 1,093 rows across all 16 shards. Of these, 920 met budget, 111 refused, 61 ran slow and one timed out. The report requires every row to meet budget. The [gallery bake](https://github.com/samchon/automovie/actions/runs/49369132038/job/151936870622) dispatched all 359 jobs. It produced 327 takes, refused 28 scenes and hit the 120 s compute limit on `sled-and-carry`, `cavalry-charge`, `workshop` and `a-motorcycle-ride`. Separate these from variants left in the queue when the scene check exhausted its overall budget.

The 120 s profile timeout occurred during preparation of `scene:chokehold:3` on checkout `fa1fd9b342`. Its composition changed. For the same ID and composition digest as the earlier run below, 12 previously measured takes now refuse. Start with `cafe`, `partner-dance` and `car-trip` variants 0, 1 and 3, `victory-lap` variant 3 and `lifts-and-carries` variants 0 and 1. Eight previously refused takes with matching digests now meet budget. Seven changed from measured to slow and seven from slow to measured.

The [profile for PR head `00d42951b4`](https://github.com/samchon/automovie/actions/runs/49342522051) failed. The [combined artifact](https://github.com/samchon/automovie/actions/runs/49342522051/artifacts/16785833655) contains 1,093 distinct indices across 16 shards. Every row records checkout revision `13dffcd75d`.

| ID prefix | Measured within budget | Slow | Refused |
| --- | ---: | ---: | ---: |
| `scene` | 539 | 53 | 107 |
| `trial` | 147 | 0 | 0 |
| `fixture` | 120 | 1 | 0 |
| `human` | 77 | 4 | 0 |
| `entity` | 44 | 0 | 0 |
| `archive` | 1 | 0 | 0 |
| Total | 928 | 58 | 107 |

No row timed out. All refusals came from scenes. The six slowest rows by elapsed time were four `cavalry-charge` takes and two `rowing` takes. Compare the same ID, composition digest and frame rate across revisions. Separate refusals that now finish from changes to the cost of cases that finished in both runs.

[The profiler](../../website/build/profileServe.ts) marks a case slow when mean sampling time exceeds the frame interval or preparation plus sampling exceeds a positive film duration. The [100 ms preparation target](handover.md#can-ordinary-actions-prepare-in-under-100-ms) measures a different cost. Only 57 of the 147 `trial` rows prepared in under 100 ms. The rows for `plank`, `pushUp` and `sidePlank` took 130.3, 140.7 and 250.0 ms respectively.

## Unit and integration results

On `bb709b98b4`, the [unit suites](https://github.com/samchon/automovie/actions/runs/49462658785/job/152263300653) passed 26,530 of 26,553 cases. Motions accounted for 21 failures, human for one and CLI for one. [Integration](https://github.com/samchon/automovie/actions/runs/49462658785/job/152263300279) passed all 18 cases. The [aggregate job](https://github.com/samchon/automovie/actions/runs/49462658785/job/152269493440) propagated the unit failure.

The 18 passes above predate the split in `04ee1eb0b2`, `0824091aeb` and `233f58ded3`. Check the in-memory cases in the [unit job](../../.github/workflows/test-run.yml) and the workspace host scenarios and installed SDK cases in [E2E](../../.github/workflows/e2e.yml). Each job reports its own verdict.

### Earlier test runs

On `0d8b3aeaf3`, [integration passed](https://github.com/samchon/automovie/actions/runs/49385631704). The [aggregate job](https://github.com/samchon/automovie/actions/runs/49385631704/job/152004261528) propagated the [15 unit failures](https://github.com/samchon/automovie/actions/runs/49385631704/job/151995796554). Use the following groups to reproduce the failures with the original limits.

| Package | Failures | First observations |
| --- | ---: | --- |
| Core | 2 | The hidden component and gap test expects an unresolved grid. The unconstrained lower arm unexpectedly returns a hinge seed. |
| Human | 3 | The transfer uses the longest projected edge, a diagonal on the test grid. Independent tangent and bitangent scales omit shear in that basis. Both octahedral decoders subtract rounded fractions at the fold, leaving opposite residuals for equivalent borders. PP lip separation reached 0.040027 mm against 0.04 mm. |
| Motions, car entry | 5 | Two plans miss the seat by 100 mm at `bear4`. Two low openings lack the expected refusal. The steering arm starts 2.6 mm inside the spine collider. Trace support fitting before door clearance. |
| Motions, other contacts | 5 | Check the hair pull and open-hand strike against chest clearance, the utensil and arm-wrestling grips against wrist rotation, and the assisted walk against displayed hand positions. |

On `4b917337d5`, the [ordinary exchange](https://github.com/samchon/automovie/actions/runs/49369132044/job/151975610787) lost the placement event. The giver's arm needed 2.730 s on a 1.000 s trajectory. A stationary placement must report this during pacing so the receiver schedules the pickup against the revised release. Moving receivers retain their own clocks.

The [unit retry](https://github.com/samchon/automovie/actions/runs/49369132044/job/151975607716) stopped before all suites reported. In the projected tube, core subtracted the original normal delta while the shader added its half-precision value. Use the same conversion as Three.js `7817146e973c`, `src/extras/DataUtils.js`, when preparing the contact projector. The four skinning cases still require normal error below `1e-5`.

Compare the same `Run the unit suites` step. The jobs include setup time and run concurrently.

| PR head | Unit step | Unit and integration jobs |
| --- | ---: | --- |
| `31080deb99` | 12 min 32 s | [Passed](https://github.com/samchon/automovie/actions/runs/49335518967) |
| `00d42951b4` | 10 min 20 s | [Passed](https://github.com/samchon/automovie/actions/runs/49342521974) |

The difference was 132 seconds. The second run predates the folded delegator suites in `1c26f77f0d`, restored assertions in `c028e649dc`, texture closure tests in `0a2f85a297` and shared construction realizations in `4170b1dff3`. Check those changes together for coverage and runtime. The separate [website check](https://github.com/samchon/automovie/actions/runs/49342521934) failed on `00d42951b4`. The [combined website run](https://github.com/samchon/automovie/actions/runs/49350451747) includes the fixture and entry point changes in `ccade843c1` and `087473b6c0`.

The [test program type check](https://github.com/samchon/automovie/actions/runs/49350455570) failed on `546d5aa0c1` at line 19 of `measureRenderTextureClosure.test.ts`. The [core test changes](core-tests.md) in `318c94aa28` supply the missing `a` and `hex` fields.

See the [runner, host and human test coverage](remaining-tests.md) for isolation checks, geometry cases and the limits of earlier local runs.

## Skin preparation and rendering

The [F1 preparation job on `bb709b98b4`](https://github.com/samchon/automovie/actions/runs/49462658779/job/152263301543) passed five of six checks. The version 54 archive occupied 9.566 MiB. Warm loads took 158.29 ms from disk and 146.72 ms from memory. The decoded skin passed integrity checks and the archives matched byte for byte with zero, one and four workers.

Cold preparation took 70.601 s and failed the cold check in that run. In that four-worker run, [construction](human-5146-construction-lod.md) took 15.432 s, [realization](human-5150-workers.md) 29.182 s and the eye and mouth pieces 7.702 s. These intervals total 52.316 s. The job did not time conic conversion, recursive evaluation, joins, cuts, meshing or smoothing individually. The effect of worker startup on those CI intervals remains unknown.

### Local F1 geometry profile

A single synchronous `parity-w0` run at `5d467b33bd` took 73.712 s on Windows x64 with Node 24.18.0 and an AMD Ryzen AI Max+ 395. Process 21476 used the F1 master grid, the `body-closeups` preset and zero workers. [Full geometry generation](human-5146-construction-lod.md) took 55.962 s before rigging. The version 54 archive occupied 10,030,592 bytes.

| Stage | Wall time | Largest costs inside the stage |
| --- | ---: | --- |
| Construction | 19.993 s | Mouth cutting took 11.041 s and embedding ten nails took 5.468 s. Together they accounted for 82.6% of construction. |
| Realization | 28.373 s | Merge normals took 7.163 s, mesh grids 4.696 s and merge seeds 3.202 s. Creating leaf lofts here took 0.755 s. Earlier loft preparation falls under construction. |
| Eye and mouth pieces | 7.596 s | Mouth pieces took 7.489 s. |

The two arm roots accounted for 10.638 s of realization, including 6.658 s of merge normals. They overlap the stage costs above. Six finger joins accounted for 97.2% of merge seed time. Inspect those joins and the two mouth paths before changing general loft evaluation. The profile does not separate the operations inside the mouth cut.

Measure one slider change on an already prepared model through updated mesh positions and normals. The 16.6 ms target excludes rigging. This run generated the full model once and left edit latency unmeasured.

### Acceptance checks

Report four-worker `cold-w4` startup and rigging separately from interactive mesh updates. Real-time mesh updates and motion are the minimum. Continue optimizing until a full review of the measurements finds no actionable savings. The Windows profile cannot establish the cost of an individual stage on the CI runner.

Compare the full skinned vertex count with the 40,000 to 80,000 target. The 36,133 body vertices alone cannot establish that count. Check [archive identity](human-archive.md), [typed decoding](human-5148-decode.md) and [preparation loops](human-5151-hotloops.md) against the same preset.

The [human campaign](https://github.com/samchon/automovie/issues/5152) and [handover](https://github.com/samchon/automovie/pull/5160#issuecomment-7705096619) also require [GPU morph checks](https://github.com/samchon/automovie/pull/5160#issuecomment-7706298717) and [live parameter editing](https://github.com/samchon/automovie/pull/5160#issuecomment-7706299667). The archive job does not establish GPU memory use, edit latency, position error or visual quality.

Use the [texture allocation and readback calculations](render-sparse-morph-and-readback.md) to compare the inventory with [live rendering and edits](sparse-morphs.md) in `21a44f6dbd`.

| Work | Acceptance measurement |
| --- | --- |
| [Geometry](https://github.com/samchon/automovie/issues/5146), [parallel preparation](https://github.com/samchon/automovie/issues/5150) and [hot loops](https://github.com/samchon/automovie/issues/5151) | Measure construction, realization and skin preparation separately. Compare one worker and multiple workers bit for bit. |
| [Cache](https://github.com/samchon/automovie/issues/5147) and [archive](https://github.com/samchon/automovie/issues/5148) | Warm preparation at most 2 s and archive at most 15 MiB. Verify the format version and digest after encoding changes. |
| [Sparse GPU morphs](https://github.com/samchon/automovie/issues/5149) | At most 15 MiB of morph memory and at most 0.000001 m of GPU versus CPU position error. |
| [Parametric edits](https://github.com/samchon/automovie/issues/5154) | At most 16.6 ms from a parameter change to the updated mesh at 60 fps. Check [skeleton alignment](human-5154-parameters.md) separately. |

After motion and unit work passes verification, capture each F1 set separately and compare `body-closeups`, `combined-matrix`, `expression-matrix` and `mouth-matrix` at 960 × 960 against a baseline captured in a clean clone of `origin/master`. Any visual regression remains open.

## Source comparisons

The [Godot comparison](godot-comparison.md) maps 250 tasks across AutoMovie `522c294930` and Godot `7c97c297793c`. It covers source capabilities only.

For a moving target, start with [evaluation at the scheduled event](motion-source-survey.md#evaluate-a-moving-target-at-its-event). Check the [conditions for sharing inverse kinematics inputs](motion-methods-survey.md#shared-targets-and-inverse-kinematics) before reusing a pose across candidates. Both surveys describe proposals. Their work counts do not establish speedups.

The local checkouts under `D:/github/contributions` supply the following implementation references. Each link pins the inspected revision.

| Implementation | Design consequence |
| --- | --- |
| [MuJoCo `mj_forwardSkip`](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_forward.c#L2628-L2675) separates position, velocity and acceleration work. | Reuse a stage only while its inputs hold. In `621a5984c1`, the reduced support search still needs parent rotations for the Jacobian and both ends of each active pair. Full admission and fallback retain the whole body. |
| [ozz-animation `UpdateCache`](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc#L188-L240) restores nearby keyframes on seeks and marks overwritten entries stale. | Compare out-of-order and sequential pose reads at identical times. Cached track state must leave the sampled pose unchanged. |
| [Three.js `WebGLMorphtargets`](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/webgl/WebGLMorphtargets.js) allocates a floating-point RGBA texture layer for every target. | The dense buffer costs 16 × width × height × target count bytes, including row padding. Compare that allocation with the full sparse layout, including indices, offsets and deltas. Measure the archive separately. |
