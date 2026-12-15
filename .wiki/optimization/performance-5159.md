# Motion, tests and human skin in PR #5159

[PR #5159](https://github.com/samchon/automovie/pull/5159) combines the motion and test changes with [PR #5160](https://github.com/samchon/automovie/pull/5160) on `perf/motion-production`. The first combined head was `546d5aa0c1`. The [combined motion profile](motion-5132.md) and [test run](https://github.com/samchon/automovie/actions/runs/49350451626) failed on that head. The tables below cover earlier revisions.

## Motion results

For the later `70e51b568f` run, see [shared motion primitives](motion-primitives.md) for the stage totals, failures during preparation and rules for comparing the next run.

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

Check the next profile for the effects of grasp reuse and reduced support frames in `621a5984c1`, grip and support transitions in `70d108b72d` and seated clearance in `896708fd38`. The later grip changes in `53f21e7085` require a run that includes that commit.

## Unit and integration results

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

The [test program type check](https://github.com/samchon/automovie/actions/runs/49350455570) failed on `546d5aa0c1` at line 19 of `measureRenderTextureClosure.test.ts`. The [core test changes](core-tests.md) in `318c94aa28` supply the missing `a` and `hex` fields. A later run must verify the correction.

See the [runner, host and human test coverage](remaining-tests.md) for isolation checks, geometry cases and the limits of earlier local runs.

## Skin preparation and rendering

The merge through `1cc650835d` brought in the [human campaign](https://github.com/samchon/automovie/issues/5152). The [handover](https://github.com/samchon/automovie/pull/5160#issuecomment-7705096619) links the plans for [geometry and GPU morphs](https://github.com/samchon/automovie/pull/5160#issuecomment-7706298717) and [parallel preparation and editing](https://github.com/samchon/automovie/pull/5160#issuecomment-7706299667). The following targets still require measurements on the integrated implementation.

The [construction and fixed master topology](human-5146-construction-lod.md) in `7e3e40f277` and `092446e2ff` target 40,000 to 80,000 vertices. The [archive and CLI cache](human-archive.md) use this preset through `4c17cfa08c`. Check the worker host in `4709b6fce6` together with the restoration, cache identity and failure handling changes in `4b392d8087`. Verify the version 52 digest pins before timing cache hits.

Use the [texture allocation and readback calculations](render-sparse-morph-and-readback.md) to compare the inventory with [live rendering and edits](sparse-morphs.md) in `21a44f6dbd`.

| Work | Acceptance measurement |
| --- | --- |
| [Geometry](https://github.com/samchon/automovie/issues/5146), [parallel preparation](https://github.com/samchon/automovie/issues/5150) and [hot loops](https://github.com/samchon/automovie/issues/5151) | Cold preparation at most 25 s. Compare one worker and multiple workers bit for bit. |
| [Cache](https://github.com/samchon/automovie/issues/5147) and [archive](https://github.com/samchon/automovie/issues/5148) | Warm preparation at most 2 s and archive at most 15 MiB. Verify the format version and digest after encoding changes. |
| [Sparse GPU morphs](https://github.com/samchon/automovie/issues/5149) | At most 15 MiB of morph memory and at most 0.000001 m of GPU versus CPU position error. |
| [Parametric edits](https://github.com/samchon/automovie/issues/5154) | At most 16.6 ms per edit at 60 fps. Verify the [fixed master and skeleton](human-5154-parameters.md) across parameter changes. |

After motion and unit work passes verification, capture each F1 set separately and compare `body-closeups`, `combined-matrix`, `expression-matrix` and `mouth-matrix` at 960 × 960 against a baseline captured in a clean clone of `origin/master`. Any visual regression remains open.

## Source comparisons

The local checkouts under `D:/github/contributions` supply the following implementation references. Each link pins the inspected revision.

| Implementation | Design consequence |
| --- | --- |
| [MuJoCo `mj_forwardSkip`](https://github.com/google-deepmind/mujoco/blob/da8449a12f4ced1b41fbb8418b863ef437037957/src/engine/engine_forward.c#L2628-L2675) separates position, velocity and acceleration work. | Reuse a stage only while its inputs hold. In `621a5984c1`, the reduced support search still needs parent rotations for the Jacobian and both ends of each active pair. Full admission and fallback retain the whole body. |
| [ozz-animation `UpdateCache`](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc#L188-L240) restores nearby keyframes on seeks and marks overwritten entries stale. | Compare out-of-order and sequential pose reads at identical times. Cached track state must leave the sampled pose unchanged. |
| [Three.js `WebGLMorphtargets`](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/webgl/WebGLMorphtargets.js) allocates a floating-point RGBA texture layer for every target. | The dense buffer costs 16 × width × height × target count bytes, including row padding. Compare that allocation with the full sparse layout, including indices, offsets and deltas. Measure the archive separately. |
