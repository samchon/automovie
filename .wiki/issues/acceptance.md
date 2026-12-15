# Acceptance of PR #5016

## Recheck at 6e5eef9ea8

On December 13, 2026 at 23:28 KST, 153 of the 205 [indexed issues](#issue-index) were open. The other 52 were closed. The 32 open Human issues remain outside this count. [#5081](https://github.com/samchon/automovie/issues/5081#issuecomment-7674205042) closed after this inventory. The syntax-tree check found explicit types on 1,273 initialized declarations in CLI and 46 in Template. [Build](https://github.com/samchon/automovie/actions/runs/49115520530) passed, as did 415 CLI and 23 Template tests.

I compared both paths in every index row against the tree and the diff from `d583548049` to `6e5eef9ea8`. Of 205 rows, 32 changed only the selected implementation, 19 only the selected check, 20 both and 134 neither. One removed workflow accounts for all three rows with a missing path. [a895dc2f75](https://github.com/samchon/automovie/commit/a895dc2f75) retired the startup job selected by #5019, #5069 and #5033. The other 202 rows still have both paths. These counts include shared files and do not establish behavior.

### First focused round on December 14

[Issue #5035](https://github.com/samchon/automovie/issues/5035#issuecomment-7674759811) closed after checking emitters for all 15 diagnostic codes, the five cited documentation sites and the grammar, shot contract and motion validation suites. These paths did not change between `d0d724c120` and `895880de27`.

The local motion selection at 00:09:31 KST passed 17 of 19 tests on the shared tree at `08a4d99555`, including 12 of the 14 previously failing motion cases in the selection. The remaining failures involved a two-person handover and loading laundry. A separate in-memory probe reproduced a 25.55 mm displacement and an 88.21° attitude error at 0.55 and 0.75 s. Substituting only the two generic scalar curve functions from `6e5eef9ea8` restored the laundry placement. Commit `895880de27` restricted that change to machine sliders after the motion selection. The integrated household check remains unverified.

The 00:11 engine selection passed 41 of 42 tests. The stride test passed the gap check and failed the later exhausted foothold assertion. The shared type watch completed at 00:09:50. Neither local selection establishes a green package.

### Integrated checks

[Test 49115520632](https://github.com/samchon/automovie/actions/runs/49115520632/job/151084898347) passed 25,063 unit tests and failed 111 in 68 files. The four integration scenarios passed, including the ordinary prop exchange and public name checks. [Test build](https://github.com/samchon/automovie/actions/runs/49115520523) passed. The [installed SDK](https://github.com/samchon/automovie/actions/runs/49115520547) still failed two cases. Keep the [website profile](../ci/motion-profiles.md) separate from unit test timing.

| Package | Failed tests | Files with failures |
| --- | ---: | ---: |
| Motions | 83 | 45 |
| Engine | 15 | 14 |
| Archetypes | 7 | 6 |
| Gallery | 4 | 1 |
| Recovery | 1 | 1 |
| Viewer | 1 | 1 |

The [motion test artifact](https://github.com/samchon/automovie/actions/runs/49115520632/artifacts/16679840235) records 7,334 assertions in 2,564 files, with 7,251 passing, 83 failing and none pending or marked todo. Of the passing cases, 385 exceeded one second and 71 exceeded ten seconds. Successful examples include climbing a tree (89.247 s), push-up variants (87.221 s), threading footwear (68.134 s) and a side plank (65.286 s). The longest failing assertion ran for 1,014.780 s. Each duration covers the test body, which can prepare more than one action and inspect many samples. Use the [phase measurements](../optimization/rebaseline.md) to separate preparation from playback.

### Failures in the indexed checks

Joining all 205 selected check paths to the unit failures gives 36 rows in 22 distinct files. A failing file identifies a regression to inspect. Check the failing case before attributing it to an issue. The 169 remaining rows include checks outside the unit run and cases that depend on failing callers.

| Files | Issues sharing those files |
| --- | --- |
| Reach and Meeting | #4867, #4970, #4973, #4979, #4900 |
| Mat, Stretching and GymMachine | #4994, #5009, #4927, #4928, #4892, #4920, #4929, #4926 |
| NonContactCuts, Everyday and Household | #5114, #4997, #4918 |
| HumanAidWalk, humanCoupledSupportWalk and Gait | #4966, #4976, #5111 |
| Hostage, prepareHumanStrikeDefend, Grappling, StageFight and Fencing | #4002, #4881, #4908, #4937, #4942, #4936, #4938, #4939, #4943 |
| Gymnastics, Throwing, Sport, AquaticCrew and Court | #4969, #4915, #4921, #4932, #4934, #4954, #4986 |
| PopulationRuntime | #5036 |

[691393d415](https://github.com/samchon/automovie/pull/5016#pullrequestreview-6320439585) records local checks of 22 of the 111 failures. The population failure concerned the refusal from a formation query. Its check now verifies the affected field and reason. The compiled [slot](../../packages/interface/src/production/IAutoMovieInstanceSlot.ts) and [set](../../packages/interface/src/production/IAutoMovieCompiledInstanceSet.ts) require the placement fields and prototype inventory. The old scheduling entry point and production deliverable left in `430f955c22` and `969f2e7d33`. Review the surviving consumers on integrated CI.

The [59 command issues](dependencies.md#tracker-acceptance) still require their own scenarios. In particular, an SDK fixture for an entity law cannot verify the Gallery composition, site playback or missing-stage explanation in #5099 and #5100. A passing unit test cannot replace the [master-only checks](dependencies.md#tracker-acceptance) for #5002 and #5013.

## Recheck at d583548049

On 2026-12-13 KST, GitHub listed 237 open issues. All 205 in the [issue index](#issue-index) were open. The other 32 matched the [Human exclusions](dependencies.md#scope-at-the-december-13-intake). No new issue entered this PR. Count the 24 closed aliases under their surviving issues and retain the 28 [unnumbered requests](#requests-without-an-issue-number) as cases.

The [hosted checks](#check-boundaries) ran on `ccb00a094a`, 34 commits behind this cut. Five passed and three failed. All 158 distinct source paths and 146 distinct check paths in the index exist at `d583548049`. Their presence establishes where to investigate. Acceptance still requires the issue's cases and any [tracker checks](dependencies.md#tracker-acceptance).

### Changes since 21823e47bd

`git diff --name-only 21823e47bd d583548049` intersects one or both selected paths in 20 rows. The other 185 rows can still inherit changes through their dependencies. The following groups cover the 20 rows once. The run descriptions come from the named commits. They have no verdict for the combined revision.

| Issues | Changed paths or observations | Remaining check |
| --- | --- | --- |
| #4949 | `0bd5ebdb68` registered [column-to-square](../../gallery/src/scenes/data/SCENE_COLUMN_TO_SQUARE.ts). The first kneel had 11.43 mm of thumb penetration at 24.92 s. `c0f99aec80` records [hand clearance](../../packages/motions/src/internal/floor-support/kneeling/planKneel.test.ts) at 48 Hz, [four takes](../../gallery/src/checks/SCENE_COLUMN_TO_SQUARE.test.ts) and a 331-frame website check after the fix. | Recheck the kneel on the integrated build. The second scene, `line-volley`, remains empty. |
| #4950, #4951, #4952, #4955, #4956 | The same [scene list](../../gallery/src/scenes/data/SCENES_PLANNED.ts) still has `mounted-archery` and `chariot` under #4950, `cannon-crew` under #4952, `throwing-weapons` under #4955 and one shared `siege` under #4951 and #4956. | Together with `line-volley`, six records still return [no cast, composition or takes](../../gallery/src/scenes/data/SceneBuild.ts). Check each replacement through the installed SDK, Gallery and website. |
| #4942, #4953, #4958, #4959 | The file changed only for the formation. These four rows also select that file. | Reproduce their own cases. The formation run covers none of them. |
| #5031 | `0fa61e98ba` changed the ring resolver and its tests. The commit reports 507 matching images. | Inspect the [six form findings](../visual/polygon-man.md#form-findings) and matching collision surfaces. Image agreement alone leaves pre-existing defects open. |
| #4904, #4900, #4869, #4973, #4979, #5018 | The handshake, meeting, touch, reach and installed composition paths changed. `513da298b4` records four meetings at 12, 24 and 48 Hz and 214 of 216 motion tests passing. | Reproduce brace timing, leg continuation and the three phone takes with torso overlap at 96 Hz. Run [installed composition](../../test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts) separately for role order and foot drift. |
| #5099, #5100 | `874412a3d6` changed the shared [entity scene test](../../gallery/src/scenes/data/SCENES_ENTITY.test.ts). `7580e5ea59` changed [legged playback](../../packages/motions/src/internal/nonhuman-locomotion/legged-motion/move.test.ts). | Match each [unstaged law](../../gallery/src/scenes/data/UNSTAGED_ENTITY_LAWS.ts) to an available rig and check the displayed takes. |
| #5034 | `d583548049` added [half-frame rounding and rate checks](../../packages/ingest/src/internal/wave/resampleProductionAudio.test.ts). It records 18/18 wave and speech cases at 11:18:50 KST and 10/10 film sound cases at 11:19:41 KST. | Check the integrated shot boundaries under #5042 separately from resampling. |

### Independent regression groups

The following five files account for 22 distinct failures on `ccb00a094a`. Reproduce each file once before assigning individual cases. The counts cover whole files, including cases outside the listed issues.

| Investigation | Cases | First comparison |
| --- | ---: | --- |
| [Sports](../../packages/motions/src/sport/AutoMovieMotionHumanSport.test.ts) #4921, #4932, #4934 | 7 | Match the authored contact time to the footfall, strike or exchange. Separate a refused setup from a missed contact. |
| [Mat](../../packages/motions/src/exercise/AutoMovieMotionHumanMat.test.ts) #4927, #4928 | 6 | Measure support drift at entry, through the hold and on exit. Reuse the same run for #4994 and #5009. |
| [Standing exercise](../../packages/motions/src/internal/workout-planning/prepareStandingExercise.test.ts) #4993, #4924 | 3 | Compare the planted feet and repetition clock with the declared support windows. |
| [Wardrobe](../../packages/motions/src/dressing/AutoMovieMotionHumanWardrobe.test.ts) #4849, #4974 | 3 | Check sleeve clearance and the exact frame of the transfer from grip to wear. |
| [Textile](../../packages/motions/src/everyday/AutoMovieMotionHumanTextile.test.ts) #4964 | 3 | Compare the two grip trajectories with the material anchors before and after release. |

Two source findings have independent checks. #5003 still uses a [provisional step of 0.35 hip heights](../../packages/motions/src/internal/dance-choreography/WORKOUT_DANCE_STEP.ts). Measure ankle range and heel roll across builds. For #5033, `git grep -n campaign/performance d583548049 -- .github/workflows` finds the startup job and five cancellation exceptions. Verify the retained workflows after cleanup.

## Baseline at 21823e47bd

The sections below preserve the earlier source and check selections. At that revision, seven empty Gallery scenes and unfinished CI cleanup directly affected seven issues. The available runs do not establish a completion percentage.

This December 13 snapshot covers the [205 issues and their dependencies](dependencies.md), including the 24 [merged scenarios](dossier.md#merged-into-a-concrete-issue) and 28 [requests without an issue number](#requests-without-an-issue-number). It excludes uncommitted work. The [46 optimization missions](dependencies.md#performance-work) and [campaign requirements](dependencies.md#campaign-work-beyond-issue-closure) overlap these issues. Keep their measurements separate.

## What to reproduce first

| Cause to investigate | Observation on the tested revision | Local work to exercise |
| --- | --- | --- |
| Suite failures | Two Motion files failed at suite level. [Legged imprint](../../packages/motions/src/internal/nonhuman-locomotion/prepareLeggedImprint.test.ts) asserted `result.success`. [Brace for impact](../../packages/motions/src/internal/standing-transitions/standingTransitionsBraceForImpact.test.ts) rejected the arm speed. | Check the original findings and values with the fitted leg bend in `2432737011` and arm retiming in `e98077fedb`. Count collected cases again. |
| Arm clearance and timing | In the website failure lines, 44 contain ` region:`, 20 contain ` duration:` and eight report a reach goal outside the admitted trajectory. The [arm solver suite](../../packages/motions/src/internal/arm-trajectory/human-arm-trajectory/solve.test.ts) had five failures. | Compare the first invalid interval, target, actual clearance and speed before attributing these labels to a shared defect. Keep full and partial playback separate. |
| Contact and support across transitions | All four `meeting` takes failed on stage order. The installed composition failed on handshake role and timing. Two gait transition cases and the noncontact cut failed. | Compare `5507ec8b63` and `f616021691` with the failing revision. Measure stand drift separately. Recheck any changed contact against the same Polygon Man geometry. |
| Gallery inventory and scheduling | The website recorded 536 distinct scene and take pairs across 174 scenes on lines starting with `FAIL` after the timestamp. Of these, 351 expired in the queue, seven timed out in computation and 178 had other failures. The playground cue check failed separately. | Recheck `1991968ac9` against the inventory and cue checks. Record dispatch and outcome separately. A queued timeout gives no motion verdict. |
| Result migration | The public name and exchange scenarios failed on CI. | The commit message of `21823e47bd` records nine local template tests and a filtered rerun of both scenarios. Run all four on one head and exercise the remaining [result consumers](../result-refactor-handoff.md). |

## Check boundaries

[CI on ccb00a094a](https://github.com/samchon/automovie/pull/5016/checks) had five successes and three failures. [Build](https://github.com/samchon/automovie/actions/runs/48994314752), [test build](https://github.com/samchon/automovie/actions/runs/48994314776), [CLI startup](https://github.com/samchon/automovie/actions/runs/48994314833) and two Socket checks passed. [Installed production](https://github.com/samchon/automovie/actions/runs/48994314854/job/150695805391), [website](https://github.com/samchon/automovie/actions/runs/48994314721/job/150695803901) and [tests](https://github.com/samchon/automovie/actions/runs/48994314767/job/150695804170) failed.

The test job reported 24,638 passing and 244 failing unit cases. The 244 case failures span 132 files. The two suite failures bring the file total to 134.

| Package | Failed cases | Failed files including suite failures |
| --- | ---: | ---: |
| Motion | 210 | 106 |
| Engine | 15 | 14 |
| Archetypes | 8 | 7 |
| Render | 5 | 2 |
| Gallery | 4 | 3 |
| Recovery | 1 | 1 |
| Viewer | 1 | 1 |

The integration runner passed motion-take branching and native module verification. It failed prop exchange and public name resolution. [The workflow](../../.github/workflows/test-run.yml#L70) invokes the unfiltered runner and the [testing guide](../../.agents/skills/development/testing/running.md#L27) describes it. #5068 still needs four passes together.

Eleven commits separate the hosted and local revisions. Seven of the 132 files with failing cases changed directly, accounting for 24 of the old failures. Their shared dependencies also changed. Only another run can establish the remaining count.

## Implementation findings

- [Gallery](../../gallery/src/scenes/data/SCENES_PLANNED.ts#L411) calls [planned](../../gallery/src/scenes/data/SceneBuild.ts) seven times. Each returns an empty cast, a null composition and no takes. The six affected rows are #4949, #4950, #4951, #4952, #4955 and #4956. The shared `siege` entry counts once. [Grappling](../../gallery/src/scenes/data/SCENES_PLANNED.ts#L1213) now calls the mutual action twice despite retaining #4942 in `needs`. All four grappling takes expired before dispatch on CI.
- [Campaign startup](https://github.com/samchon/automovie/blob/d583548049/.github/workflows/campaign-cli-startup.yml) and the `campaign/performance` cancellation exceptions in build, E2E, test-build, test-run and website remain under #5033. The campaign capture workflow is absent.
- The [dance step](../../packages/motions/src/internal/dance-choreography/WORKOUT_DANCE_STEP.ts) still ties its provisional value to the ankle limit in #5003. [Walking](../../packages/motions/src/internal/walk-step-schedule/prepareHumanWalkFootTracks.test.ts#L21) now tests the velocity on both sides of toe-off. The remaining [minimum knee angle](../../packages/motions/src/internal/walk-step-schedule/prepare-human-walk/LEAST.ts) also serves root height. Check its callers before treating a name match as the original #5000 clamp.
- [Stairs](../../packages/motions/src/executable/cases/stairsCases.ts#L248) record a separate refusal per flight. The adjacent box test cannot establish #4991's sweep. The six legacy filenames named for deletion in #5080 are absent. Eight of #4994's ten named files had 29 failing cases on CI. Reconcile case names because other cases in those files can fail too.
- For #5108, #5113 and #5114, the [walk transition table](../../packages/motions/src/internal/locomotion/walkCuts.ts), [kneel yields](../../packages/motions/src/internal/everyday/everydayKneel.ts#L30) and [look exits](../../packages/motions/src/internal/everyday/everydayLook.ts#L50) exist. Check them with seat, foot and hand bearing through the join. The three linked test files below all failed on CI.
- Keep [installed checks and the external benchmark](dependencies.md#campaign-work-beyond-issue-closure) unresolved where the old acceptance commands conflict with the handoff exclusions. Repository fixtures cannot establish a named production's runtime.

## Work without a matching issue number

Thirty issues have no reference in the selected commit messages. Two are trackers (#5002 and #5013). For the other 28, the source paths below give starting points even where behavior remains uncertain.

| Issues | What exists at this revision | Limit of the observation |
| --- | --- | --- |
| #3530, #4867, #4970, #4973, #4979 | Measured shoulder table, arm swivel chain, transport choice and an authored `windup.target` | The arm path alone leaves the straight leg and the full timing sweep open. |
| #4849, #4873, #4892, #4896, #4900, #4901, #4911, #4920, #4993, #4995 | Wardrobe threading, pickup, self contact, load handling, partner holds, the five tool entries, gesture stroke preparation, stretching, support keys and a two-needle stitch | The existence of a planner does not establish contact across builds. In particular, the hand and held-prop Reach case failed. |
| #4914, #4958, #4966, #4974 | Tiptoe, dog and ox staging, a braced aid walk and jacket preparation | The website left dog-and-ox queued. Walking-with-cane logged three failures and wardrobe-change four. |
| #5020, #5021, #5023, #5024, #5041, #5082 | Nested error traversal, help handling, fenced reference stripping, generated ignores, shot grading and a format reader | The native module scenario passed. The other installed cases need their own observations. |
| #5108, #5113, #5114 | Walk, kneel and look transitions | See the transition failures above. |

## Issue index

The [tracker conditions](dependencies.md#tracker-acceptance) apply in addition to each row. For the 59 children of #4948, check the public plan and registration, [scene status](../../gallery/src/scenes/package/SceneStatus.test.ts), actual bakes and stills. The issue link gives the full acceptance conditions. Each row selects one source or consumer and one nearby check. A nearby check may need new cases.

The messages in `git log 1ee469e100..21823e47bd -- packages gallery test website .github` mention 175 of the 205 issues. For 131 issues a referencing commit also touched a selected path. Of those, 79 touched both paths together. The commit column gives one such commit, preferring both paths. A dash means no matching commit in those roots. For example, the Rolldown changes `ec56e95302` and `0568a08d13` live in [config](../../config/rolldown.config.ts). These counts measure traceability only.

The CI column counts failed cases in the entire linked file at `ccb00a094a`. For integration and installed cases the column gives the case outcome, except that #5068 counts all four scenarios. A dash means this index assigns no result. A positive count need not implicate the issue. Across 185 rows, the 136 distinct unit files include 43 with a total of 99 failing cases. Shared files repeat. The other 20 rows point to integration, installation or workflow checks. No row infers a pass from an absent failure.

The inherited column maps each closed duplicate to its surviving issue. Keep #3718's wall outcome under #4951 and #3882's reception and defence under #4965 as well. All 24 scenario checks remain unverified on this snapshot.

### R. Structured results and partial playback

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#5102](https://github.com/samchon/automovie/issues/5102) | [Performance](../../packages/motions/src/perform/AutoMovieMotionHumanPerformance.ts) | [Performance](../../packages/motions/src/perform/AutoMovieMotionHumanPerformance.test.ts) | 1 | `d1db262f31` | – | Preserve playable prefixes and typed findings |
| [#5116](https://github.com/samchon/automovie/issues/5116) | [IAutoMovieResult](../../packages/interface/src/errors/IAutoMovieResult.ts) | [AutoMovieEngineBuiltRoute](../../packages/engine/src/architecture/AutoMovieEngineBuiltRoute.test.ts) | – | `f69b41c181` | – | Exercise all six public boundaries |
| [#5117](https://github.com/samchon/automovie/issues/5117) | [IAutoMovieResult](../../packages/interface/src/errors/IAutoMovieResult.ts) | [prop_exchange_ordinary_prop_exchange](../../test/src/integration/prop-exchange/test_integration_prop_exchange_ordinary_prop_exchange.ts) | Failed | `4b6e35e5b3` | – | Audit consumers, partial output and post-refusal effects |

### P. Polygon Man sections

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#5031](https://github.com/samchon/automovie/issues/5031) | [resolveHumanoidRingModules](../../packages/engine/src/internal/humanoid-ring-modules/resolveHumanoidRingModules.ts) | [resolveHumanoidRingModules](../../packages/engine/src/internal/humanoid-ring-modules/resolveHumanoidRingModules.test.ts) | – | `4f1d9289c1` | – | Compare all six forms, collision solids and walking |

### K. Joint limits and reach

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#3530](https://github.com/samchon/automovie/issues/3530) | [prepareMeasuredShoulderRegion](../../packages/engine/src/internal/kinematics/swing-twist-region/prepareMeasuredShoulderRegion.ts) | [prepareSwingTwistRegion](../../packages/engine/src/internal/kinematics/swing-twist-region/prepareSwingTwistRegion.test.ts) | – | – | – | Both shoulders at the cone boundary |
| [#4369](https://github.com/samchon/automovie/issues/4369) | [HIP_FLEXED_EXTERNAL_ROTATION](../../packages/engine/src/internal/humanoid-rom/HIP_FLEXED_EXTERNAL_ROTATION.ts) | [prepareFlexedRange](../../packages/engine/src/internal/joint-rom/prepareFlexedRange.test.ts) | – | `e6dc51b9db` | – | Verify the ceiling through flexion |
| [#4867](https://github.com/samchon/automovie/issues/4867) | [prepareHumanArmSwivelKey](../../packages/motions/src/internal/arm-trajectory/kinematics/prepareHumanArmSwivelKey.ts) | [Reach](../../packages/motions/src/authoring/AutoMovieMotionHumanReach.test.ts) | 11 | – | – | Check straight arm and leg swivels within 1° of interpolation |

### A. Entity rigs and moving supports

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#5028](https://github.com/samchon/automovie/issues/5028) | [createShrub](../../packages/archetypes/src/internal/plant-geometry/createShrub.ts) | [archetypeCaptureCatalog](../../packages/archetypes/src/executable/internal/archetypeCaptureCatalog.test.ts) | – | `cc2134aad8` | – | Reconcile every stock rig with a capture |
| [#5029](https://github.com/samchon/automovie/issues/5029) | [layQuadrupedHead](../../packages/archetypes/src/internal/quadruped-anatomy/layQuadrupedHead.ts) | [ofQuadrupedCarriage](../../packages/archetypes/src/internal/quadruped-placement/ofQuadrupedCarriage.test.ts) | – | – | – | Track tack and ears through head motion |
| [#5043](https://github.com/samchon/automovie/issues/5043) | [layerEquineBreathingArchetype](../../packages/archetypes/src/internal/quadruped-anatomy/layerEquineBreathingArchetype.ts) | [layerEquineBreathingArchetype](../../packages/archetypes/src/internal/quadruped-anatomy/layerEquineBreathingArchetype.test.ts) | – | `6edb1f5018` | – | Observe deformation during a breath |
| [#5044](https://github.com/samchon/automovie/issues/5044) | [layEquineHarness](../../packages/archetypes/src/internal/equine-equipment/layEquineHarness.ts) | [layEquineHarness](../../packages/archetypes/src/internal/equine-equipment/layEquineHarness.test.ts) | – | `048c7d7a67` | – | Check both harness and pack on the moving body |
| [#5045](https://github.com/samchon/automovie/issues/5045) | [geometryQuadrupedJaw](../../packages/archetypes/src/internal/quadruped-anatomy/geometryQuadrupedJaw.ts) | [prepareOfQuadrupedSkeletonArchetype](../../packages/archetypes/src/internal/quadruped-anatomy/prepareOfQuadrupedSkeletonArchetype.test.ts) | – | `531077da59` | – | Exercise jaw, ears and lips independently |
| [#5049](https://github.com/samchon/automovie/issues/5049) | [prepareSlackEquineHarness](../../packages/archetypes/src/internal/equine-equipment/prepareSlackEquineHarness.ts) | [prepareSlackEquineHarness](../../packages/archetypes/src/internal/equine-equipment/prepareSlackEquineHarness.test.ts) | – | `42c938c69c` | – | Check trace length at slack and taut limits |
| [#5050](https://github.com/samchon/automovie/issues/5050) | [layQuadrupedBodyArchetype](../../packages/archetypes/src/internal/quadruped-anatomy/layQuadrupedBodyArchetype.ts) | [layQuadrupedBodyArchetype](../../packages/archetypes/src/internal/quadruped-anatomy/layQuadrupedBodyArchetype.test.ts) | – | `531077da59` | – | Inspect continuous skin across joint movement |
| [#5051](https://github.com/samchon/automovie/issues/5051) | [nearestQuadrupedForeRoot](../../packages/archetypes/src/internal/quadruped-placement/nearestQuadrupedForeRoot.ts) | [compareEquineJointLimitsArchetype](../../packages/archetypes/src/internal/equine-body-placement/compareEquineJointLimitsArchetype.test.ts) | – | `95400cd0c3` | – | Sweep joint bounds across species and poses |
| [#5052](https://github.com/samchon/automovie/issues/5052) | [followQuadrupedTail](../../packages/archetypes/src/internal/quadruped-anatomy/followQuadrupedTail.ts) | [followQuadrupedTail](../../packages/archetypes/src/internal/quadruped-anatomy/followQuadrupedTail.test.ts) | – | `210cce67d8` | – | Check chain limits through the gait |
| [#5053](https://github.com/samchon/automovie/issues/5053) | [bowLimbs](../../packages/archetypes/src/internal/stage-prop-geometry/bowLimbs.ts) | [createBowArchetype](../../packages/archetypes/src/internal/seeded-parameters/createBowArchetype.test.ts) | – | `5a9aa0f102` | – | Check the animated prop geometry |
| [#5054](https://github.com/samchon/automovie/issues/5054) | [CAR_WHEEL_SUSPENSIONS](../../packages/archetypes/src/internal/road-vehicle-geometry/CAR_WHEEL_SUSPENSIONS.ts) | [wheelsCarBody](../../packages/archetypes/src/internal/road-vehicle-geometry/wheelsCarBody.test.ts) | – | `d32d4c1691` | – | Isolate each wheel over a height change |
| [#5059](https://github.com/samchon/automovie/issues/5059) | [AutoMovieMotionAircraft](../../packages/motions/src/entity/AutoMovieMotionAircraft.ts) | [entityArchetypePairing](../../packages/motions/src/executable/internal/entityArchetypePairing.test.ts) | – | `f59fe14a58` | – | Check the bound propeller in powered flight |

### E. Engine and package identity

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#5026](https://github.com/samchon/automovie/issues/5026) | [package.json](../../packages/engine/package.json) | [module_identity](../../test/src/fixtures/e2e-template-sdk/test_sdk_module_identity.ts) | – | `35ee859a3f` | – | Compare installed module identities |
| [#5040](https://github.com/samchon/automovie/issues/5040) | [package.json](../../packages/ingest/package.json) | [module_identity](../../test/src/fixtures/e2e-template-sdk/test_sdk_module_identity.ts) | – | `01728717a0` | – | Confirm one interface instance in render |
| [#5058](https://github.com/samchon/automovie/issues/5058) | [rolldown.config](../../config/rolldown.config.ts) | [module_identity](../../test/src/fixtures/e2e-template-sdk/test_sdk_module_identity.ts) | – | – | – | Measure transforms on the installed page |
| [#5063](https://github.com/samchon/automovie/issues/5063) | [rolldown.config](../../config/rolldown.config.ts) | [build.yml](../../.github/workflows/build.yml) | – | – | – | Confirm the TypeScript transform path |
| [#5069](https://github.com/samchon/automovie/issues/5069) | [rolldown.config](../../config/rolldown.config.ts) | [campaign-cli-startup.yml](https://github.com/samchon/automovie/blob/d583548049/.github/workflows/campaign-cli-startup.yml) | – | `038f45a667` | – | Inspect the published file count per entry |

### H. Host and command lifecycle

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#5019](https://github.com/samchon/automovie/issues/5019) | [runCliCommand](../../packages/cli/src/internal/command/runCliCommand.ts) | [campaign-cli-startup.yml](https://github.com/samchon/automovie/blob/d583548049/.github/workflows/campaign-cli-startup.yml) | – | `21bfd7290f` | – | Compare cold and warm command startup |
| [#5020](https://github.com/samchon/automovie/issues/5020) | [describeCliError](../../packages/cli/src/internal/command/describeCliError.ts) | [describeCliError](../../packages/cli/src/internal/command/describeCliError.test.ts) | – | – | – | Check nested errors in installed output |
| [#5021](https://github.com/samchon/automovie/issues/5021) | [readCliArguments](../../packages/cli/src/internal/command/readCliArguments.ts) | [readCliArguments](../../packages/cli/src/internal/command/readCliArguments.test.ts) | – | – | – | Try help after each subcommand |
| [#5023](https://github.com/samchon/automovie/issues/5023) | [removeMarkdownReferences](../../packages/template/src/internal/scaffold/removeMarkdownReferences.ts) | [removeMarkdownReferences](../../packages/template/src/internal/scaffold/removeMarkdownReferences.test.ts) | – | – | – | Retain fenced examples while stripping references |
| [#5039](https://github.com/samchon/automovie/issues/5039) | [serveProductionDrawPage](../../packages/host/src/internal/page/serveProductionDrawPage.ts) | [serveProductionDrawPage](../../packages/host/src/internal/page/serveProductionDrawPage.test.ts) | – | `37191af16b` | – | Check warm starts and shutdown |
| [#5060](https://github.com/samchon/automovie/issues/5060) | [renderScaffoldNextSteps](../../packages/cli/src/internal/scaffold/renderScaffoldNextSteps.ts) | [runCliCommand](../../packages/cli/src/internal/command/runCliCommand.test.ts) | – | `4e444ca9ef` | – | Compare next steps after create and add |
| [#5062](https://github.com/samchon/automovie/issues/5062) | [readMp4DeliveryProbe](../../packages/host/src/internal/delivery/mp4/readMp4DeliveryProbe.ts) | [readMp4DeliveryProbe](../../packages/host/src/internal/delivery/mp4/readMp4DeliveryProbe.test.ts) | – | `f1143c42ce` | – | Check unique video facts through delivery |
| [#5070](https://github.com/samchon/automovie/issues/5070) | [selectScaffoldProjectName](../../packages/cli/src/internal/scaffold/selectScaffoldProjectName.ts) | [selectScaffoldProjectName](../../packages/cli/src/internal/scaffold/selectScaffoldProjectName.test.ts) | – | `97ad173fd8` | – | Keep the installed project name |
| [#5071](https://github.com/samchon/automovie/issues/5071) | [parseJsonFile](../../packages/host/src/internal/file/parseJsonFile.ts) | [parseJsonFile](../../packages/host/src/internal/file/parseJsonFile.test.ts) | – | `68a8b7b7c5` | – | Check filenames for every invalid JSON input |
| [#5073](https://github.com/samchon/automovie/issues/5073) | [renderScaffoldNextSteps](../../packages/cli/src/internal/scaffold/renderScaffoldNextSteps.ts) | [writeScaffold](../../packages/cli/src/internal/scaffold/writeScaffold.test.ts) | – | `6338347108` | – | Compare update and fresh instructions |
| [#5074](https://github.com/samchon/automovie/issues/5074) | [readCaptureHostOptions](../../packages/host/src/internal/capture/readCaptureHostOptions.ts) | [readCaptureHostOptions](../../packages/host/src/internal/capture/readCaptureHostOptions.test.ts) | – | `2973ed4729` | – | Reject an extra review-rate slash |
| [#5075](https://github.com/samchon/automovie/issues/5075) | [serveInspectorPage](../../packages/host/src/internal/inspect/serveInspectorPage.ts) | [serveInspectorPage](../../packages/host/src/internal/inspect/serveInspectorPage.test.ts) | – | `091ca102d9` | – | Verify cleanup on an occupied port |
| [#5077](https://github.com/samchon/automovie/issues/5077) | [readCaptureHostOptions](../../packages/host/src/internal/capture/readCaptureHostOptions.ts) | [readCaptureHostOptions](../../packages/host/src/internal/capture/readCaptureHostOptions.test.ts) | – | `2973ed4729` | – | Check retained-mode refusal wording |

### S. Scaffold and CLI contracts

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#5022](https://github.com/samchon/automovie/issues/5022) | [runProductionCheck](../../packages/host/src/internal/production/check/runProductionCheck.ts) | [runProductionCheck](../../packages/host/src/internal/production/check/runProductionCheck.test.ts) | – | `6dccd70025` | – | Trace removed forms across callers |
| [#5024](https://github.com/samchon/automovie/issues/5024) | [_gitignore](../../packages/template/scaffold/production/_gitignore) | [AutoMovieTemplateScaffold](../../packages/template/src/scaffold/AutoMovieTemplateScaffold.test.ts) | – | – | – | Check fresh output for repository-only entries |
| [#5025](https://github.com/samchon/automovie/issues/5025) | [entities.md](../../packages/template/scaffold/instructions/.agents/skills/development/entities.md) | [AutoMovieTemplateScaffold](../../packages/template/src/scaffold/AutoMovieTemplateScaffold.test.ts) | – | `fc6a6c9a8b` | – | Check routing for effects, cloth and entity laws |
| [#5032](https://github.com/samchon/automovie/issues/5032) | [optics.md](../../packages/template/scaffold/instructions/.agents/skills/video/rendering/optics.md) | [template_instructions_cite_public_names](../../test/src/integration/template-instructions/test_integration_template_instructions_cite_public_names.ts) | Failed | `bd14446dfc` | – | Verify the shipped sampling name |
| [#5035](https://github.com/samchon/automovie/issues/5035) | [AutoMovieDiagnosticCode](../../packages/interface/src/production/AutoMovieDiagnosticCode.ts) | [runProductionCheck](../../packages/host/src/internal/production/check/runProductionCheck.test.ts) | – | `1dba4c5663` | – | Reconcile emitted and declared codes |
| [#5036](https://github.com/samchon/automovie/issues/5036) | [materializeCompiledInstanceSetInventory](../../packages/engine/src/internal/population-runtime/materializeCompiledInstanceSetInventory.ts) | [AutoMovieEnginePopulationRuntime](../../packages/engine/src/populationRuntime/AutoMovieEnginePopulationRuntime.test.ts) | 1 | `eadded62de` | – | Trace slot and guide readers through delivery |
| [#5037](https://github.com/samchon/automovie/issues/5037) | [readProductionLiveWearableSoftBodies](../../packages/engine/src/internal/soft-body-wearable/readProductionLiveWearableSoftBodies.ts) | [readProductionLiveWearableSoftBodies](../../packages/engine/src/internal/soft-body-wearable/readProductionLiveWearableSoftBodies.test.ts) | – | `4f4c67ecda` | – | Check each retained production contract for a caller |
| [#5038](https://github.com/samchon/automovie/issues/5038) | [CLI_USAGE](../../packages/cli/src/internal/command/CLI_USAGE.ts) | [CLI_USAGE at 6e5eef9ea8](https://github.com/samchon/automovie/blob/6e5eef9ea897d1f9251986e21b0d083304d39471/packages/cli/src/internal/command/CLI_USAGE.test.ts) | – | `994217283e` | – | Compare review options with parser |
| [#5041](https://github.com/samchon/automovie/issues/5041) | [AutoMovieEngineShotContract](../../packages/engine/src/film/AutoMovieEngineShotContract.ts) | [AutoMovieEngineShotContract](../../packages/engine/src/film/AutoMovieEngineShotContract.test.ts) | – | – | – | Check the one caller mode |
| [#5061](https://github.com/samchon/automovie/issues/5061) | [CLI_USAGE](../../packages/cli/src/internal/command/CLI_USAGE.ts) | [CLI_USAGE at 6e5eef9ea8](https://github.com/samchon/automovie/blob/6e5eef9ea897d1f9251986e21b0d083304d39471/packages/cli/src/internal/command/CLI_USAGE.test.ts) | – | `14db01ff25` | – | Match capture, inspect and render parsers |
| [#5065](https://github.com/samchon/automovie/issues/5065) | [removeUnshippedInstructions](../../packages/cli/src/internal/scaffold/removeUnshippedInstructions.ts) | [writeScaffold](../../packages/cli/src/internal/scaffold/writeScaffold.test.ts) | – | `445bb217b3` | – | Verify removal and preservation on reinstall |
| [#5066](https://github.com/samchon/automovie/issues/5066) | [CHECK_OPTIONS](../../packages/host/src/internal/production/check/CHECK_OPTIONS.ts) | [CLI_USAGE at 6e5eef9ea8](https://github.com/samchon/automovie/blob/6e5eef9ea897d1f9251986e21b0d083304d39471/packages/cli/src/internal/command/CLI_USAGE.test.ts) | – | `14db01ff25` | – | Compare check parser options with help |
| [#5072](https://github.com/samchon/automovie/issues/5072) | [MOTION_TAKE_FORMS](../../packages/host/src/internal/motionTake/MOTION_TAKE_FORMS.ts) | [CLI_USAGE at 6e5eef9ea8](https://github.com/samchon/automovie/blob/6e5eef9ea897d1f9251986e21b0d083304d39471/packages/cli/src/internal/command/CLI_USAGE.test.ts) | – | `593dc1cbf5` | – | Exercise all three forms and test usage |
| [#5076](https://github.com/samchon/automovie/issues/5076) | [CLI_USAGE](../../packages/cli/src/internal/command/CLI_USAGE.ts) | [CLI_USAGE at 6e5eef9ea8](https://github.com/samchon/automovie/blob/6e5eef9ea897d1f9251986e21b0d083304d39471/packages/cli/src/internal/command/CLI_USAGE.test.ts) | – | `593dc1cbf5` | – | Compare all capture and review flags with parsers |
| [#5082](https://github.com/samchon/automovie/issues/5082) | [readProductionModuleFormat](../../packages/host/src/internal/production/imports/readProductionModuleFormat.ts) | [production_check_native_module_verification](../../test/src/integration/production-check/test_integration_production_check_native_module_verification.ts) | Passed | – | – | Resolve a check module without format metadata |

### U. Test quality and source hygiene

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4883](https://github.com/samchon/automovie/issues/4883) | [test-run.yml](../../.github/workflows/test-run.yml) | [SceneStatus](../../gallery/src/scenes/package/SceneStatus.test.ts) | – | – | – | Detect vacuous passes across all packages |
| [#4994](https://github.com/samchon/automovie/issues/4994) | [test-run.yml](../../.github/workflows/test-run.yml) | [Mat](../../packages/motions/src/exercise/AutoMovieMotionHumanMat.test.ts) | 6 | `642547b224` | – | Recount skipped cases across all suites |
| [#5005](https://github.com/samchon/automovie/issues/5005) | [website.yml](../../.github/workflows/website.yml) | [test-run.yml](../../.github/workflows/test-run.yml) | – | – | – | Verify master on the release revision |
| [#5009](https://github.com/samchon/automovie/issues/5009) | [test-run.yml](../../.github/workflows/test-run.yml) | [Mat](../../packages/motions/src/exercise/AutoMovieMotionHumanMat.test.ts) | 6 | – | – | Compare test isolation and cost across packages |
| [#5079](https://github.com/samchon/automovie/issues/5079) | [measureRenderInventory](../../packages/engine/src/internal/render-inventory/measureRenderInventory.ts) | [AutoMovieEngineRenderTarget](../../packages/engine/src/render/AutoMovieEngineRenderTarget.test.ts) | – | `1ad296c2e4` | – | Audit retained contract forms and consumers |
| [#5081](https://github.com/samchon/automovie/issues/5081) | [runCliCommand](../../packages/cli/src/internal/command/runCliCommand.ts) | [build.yml](../../.github/workflows/build.yml) | – | `1740c5bfef` | – | Repeat the declaration audit in CLI and Template |
| [#5083](https://github.com/samchon/automovie/issues/5083) | [measureInspectionNearSurface](../../packages/render/src/internal/camera-inspection/measureInspectionNearSurface.ts) | [build.yml](../../.github/workflows/build.yml) | – | – | – | Audit body comments and function contracts |

### F. Audio, effects and media

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4956](https://github.com/samchon/automovie/issues/4956) | [SCENES_PLANNED](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | [SCENE_BREAKAWAY](../../gallery/src/scenes/data/SCENE_BREAKAWAY.test.ts) | – | – | – | Empty shared scene at line 634 despite separate breakaway coverage |
| [#5027](https://github.com/samchon/automovie/issues/5027) | [bindDrawSceneShotEffects](../../packages/render/src/internal/draw-session/bindDrawSceneShotEffects.ts) | [selectFilmSubject](../../packages/render/src/internal/production-scheduling/selectFilmSubject.test.ts) | – | `b861043771` | – | Verify particle and fluid output on the film host |
| [#5034](https://github.com/samchon/automovie/issues/5034) | [resampleProductionAudio](../../packages/ingest/src/internal/wave/resampleProductionAudio.ts) | [resampleProductionAudio](../../packages/ingest/src/internal/wave/resampleProductionAudio.test.ts) | – | `84082353d4` | – | Compare every rate pair and edge response |
| [#5042](https://github.com/samchon/automovie/issues/5042) | [lowerFilmSoundEvents](../../packages/engine/src/internal/sound-planning/lowerFilmSoundEvents.ts) | [lowerFilmSoundEvents](../../packages/engine/src/internal/sound-planning/lowerFilmSoundEvents.test.ts) | – | `deabb2c983` | – | Check sound frames at shot boundaries |
| [#5078](https://github.com/samchon/automovie/issues/5078) | [prepareFluidSurfaceGrid](../../packages/engine/src/internal/fluid-surface/prepareFluidSurfaceGrid.ts) | [buildFluidSurface](../../packages/render/src/internal/soft-surface/buildFluidSurface.test.ts) | – | `ae3d953663` | – | Check boundaries through the drawn geometry |
| [#5097](https://github.com/samchon/automovie/issues/5097) | [decodeGlb](../../packages/ingest/src/internal/gltf/container/decodeGlb.ts) | [decodeGlb](../../packages/ingest/src/internal/gltf/container/decodeGlb.test.ts) | – | `751d2b9850` | – | Skip unknown chunks after JSON and BIN |

### V. Variation, interruption and overlays

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4865](https://github.com/samchon/automovie/issues/4865) | [Style](../../packages/motions/src/perform/AutoMovieMotionHumanStyle.ts) | [Style](../../packages/motions/src/perform/AutoMovieMotionHumanStyle.test.ts) | – | – | – | Sweep family style controls |
| [#4875](https://github.com/samchon/automovie/issues/4875) | [Variation](../../packages/motions/src/authoring/AutoMovieMotionHumanVariation.ts) | [Variation](../../packages/motions/src/authoring/AutoMovieMotionHumanVariation.test.ts) | – | – | – | Compare seed replay and skill spread by family |
| [#5108](https://github.com/samchon/automovie/issues/5108) | [walkCuts](../../packages/motions/src/internal/locomotion/walkCuts.ts) | [GaitTransitions](../../packages/motions/src/locomotion/AutoMovieMotionHumanGaitTransitions.test.ts) | 2 | – | – | Exercise settled stops and overlays |
| [#5113](https://github.com/samchon/automovie/issues/5113) | [everydayKneel](../../packages/motions/src/internal/everyday/everydayKneel.ts) | [SeatedTransitions](../../packages/motions/src/everyday/AutoMovieMotionHumanSeatedTransitions.test.ts) | 2 | – | – | Check both seated and kneeling overlays |
| [#5114](https://github.com/samchon/automovie/issues/5114) | [everydayLook](../../packages/motions/src/internal/everyday/everydayLook.ts) | [NonContactCuts](../../packages/motions/src/everyday/AutoMovieMotionHumanNonContactCuts.test.ts) | 1 | – | – | Verify legal exits across noncontact families |

### B. Support and walking

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4993](https://github.com/samchon/automovie/issues/4993) | [prepareHumanKeyedSupport](../../packages/motions/src/internal/locomotion/prepareHumanKeyedSupport.ts) | [prepareStandingExercise](../../packages/motions/src/internal/workout-planning/prepareStandingExercise.test.ts) | 3 | – | – | Verify contact keys and nonstanding entry |
| [#4996](https://github.com/samchon/automovie/issues/4996) | [standingTransitionsStepOver](../../packages/motions/src/internal/standing-transitions/standingTransitionsStepOver.ts) | [standingTransitionsStepOver](../../packages/motions/src/internal/standing-transitions/standingTransitionsStepOver.test.ts) | 1 | `120dc41913` | – | Sweep every body over the obstacle |
| [#4997](https://github.com/samchon/automovie/issues/4997) | [Everyday](../../packages/motions/src/everyday/AutoMovieMotionHumanEveryday.ts) | [Everyday](../../packages/motions/src/everyday/AutoMovieMotionHumanEveryday.test.ts) | 1 | – | – | Check both feet through the lean |
| [#5000](https://github.com/samchon/automovie/issues/5000) | [prepareHumanWalkFootTracks](../../packages/motions/src/internal/walk-step-schedule/prepareHumanWalkFootTracks.ts) | [prepareHumanWalkFootTracks](../../packages/motions/src/internal/walk-step-schedule/prepareHumanWalkFootTracks.test.ts) | – | `5f937b07ac` | – | Compare toe-off velocity and reach across 14 bodies |
| [#5001](https://github.com/samchon/automovie/issues/5001) | [prepareWalkPace](../../packages/motions/src/internal/walk-step-schedule/prepareWalkPace.ts) | [prepareWalkPace](../../packages/motions/src/internal/walk-step-schedule/prepareWalkPace.test.ts) | – | `e6306df9bc` | – | Measure convergence across requested paces |
| [#5003](https://github.com/samchon/automovie/issues/5003) | [WORKOUT_DANCE_STEP](../../packages/motions/src/internal/dance-choreography/WORKOUT_DANCE_STEP.ts) | [prepareWorkoutDance](../../packages/motions/src/internal/dance-choreography/prepareWorkoutDance.test.ts) | – | – | – | Verify heel roll and derive step length and lift |
| [#5018](https://github.com/samchon/automovie/issues/5018) | [prepareStandFeet](../../packages/motions/src/internal/foot-support/prepareStandFeet.ts) | [motion_compose](../../test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts) | Failed | – | – | Measure stand drift separately from the role timing failure |
| [#5057](https://github.com/samchon/automovie/issues/5057) | [prepareSprintStart](../../packages/motions/src/internal/sprint-start/prepareSprintStart.ts) | [prepareReadSprintSetFit](../../packages/motions/src/internal/sprint-start/prepareReadSprintSetFit.test.ts) | – | `3c6126c0ad` | – | Read the mass stratum from the prepared body |

### L. Arm planning and clearance

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4911](https://github.com/samchon/automovie/issues/4911) | [gesturePrepareStroke](../../packages/motions/src/internal/gesture/gesturePrepareStroke.ts) | [gesturePrepareStroke](../../packages/motions/src/internal/gesture/gesturePrepareStroke.test.ts) | – | – | – | Measure stop-palm spread and stroke length by skill |
| [#4970](https://github.com/samchon/automovie/issues/4970) | [prepareHumanArmTransportChoice](../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTransportChoice.ts) | [Reach](../../packages/motions/src/authoring/AutoMovieMotionHumanReach.test.ts) | 11 | – | – | Measure lateral deviation while raising the hand |
| [#4971](https://github.com/samchon/automovie/issues/4971) | [plan](../../packages/motions/src/internal/martial-forms/martial-art/plan.ts) | [plan](../../packages/motions/src/internal/martial-forms/martial-art/plan.test.ts) | – | `9e9ce546fc` | – | Replay the slower timing |
| [#4978](https://github.com/samchon/automovie/issues/4978) | [prepareHumanArmTransportChoice](../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTransportChoice.ts) | [prepareHumanArmTransportChoice](../../packages/motions/src/internal/arm-trajectory/prepareHumanArmTransportChoice.test.ts) | – | – | – | Check continuity over 0.200–0.240 s and sweep 14 bodies |
| [#5012](https://github.com/samchon/automovie/issues/5012) | [trajectoryArmGoal](../../packages/motions/src/internal/arm-placement/trajectoryArmGoal.ts) | [trajectoryArmGoal](../../packages/motions/src/internal/arm-placement/trajectoryArmGoal.test.ts) | – | – | – | Audit exemptions and deferred work across callers |

### D. Displayed body and fitted clothing

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#5046](https://github.com/samchon/automovie/issues/5046) | [armourMailWall](../../packages/archetypes/src/internal/costume-fittings/armourMailWall.ts) | [torsoArmourCells](../../packages/archetypes/src/internal/costume-fittings/torsoArmourCells.test.ts) | – | `9158d8ac53` | – | Check the accepted sleeveless alternative |
| [#5047](https://github.com/samchon/automovie/issues/5047) | [limbArmourCells](../../packages/archetypes/src/internal/costume-fittings/limbArmourCells.ts) | [assembleCostumeArmour](../../packages/archetypes/src/internal/costume-fittings/assembleCostumeArmour.test.ts) | – | `e586e3d7f9` | – | Check fingers and thumb under flexion |
| [#5048](https://github.com/samchon/automovie/issues/5048) | [segmentCostumeArmour](../../packages/archetypes/src/internal/costume-fittings/segmentCostumeArmour.ts) | [segmentCostumeArmour](../../packages/archetypes/src/internal/costume-fittings/segmentCostumeArmour.test.ts) | – | `f6adc10a9d` | – | Vary shell size and wearer |
| [#5103](https://github.com/samchon/automovie/issues/5103) | [buildHumanCartoonFace](../../packages/render/src/internal/polygon-body/buildHumanCartoonFace.ts) | [createRenderPolygonFigure](../../packages/render/src/internal/polygon-body/createRenderPolygonFigure.test.ts) | – | `730a1fab8e` | – | Check topology and collision declarations after placement |
| [#5104](https://github.com/samchon/automovie/issues/5104) | [CARTOON_ACTION_UNITS](../../packages/render/src/internal/polygon-body/CARTOON_ACTION_UNITS.ts) | [buildHumanCartoonFace](../../packages/render/src/internal/polygon-body/buildHumanCartoonFace.test.ts) | – | `dc7ac1528a` | – | Match public spellings to accepted units |
| [#5107](https://github.com/samchon/automovie/issues/5107) | [prepareCartoonFaceDriver](../../packages/render/src/internal/polygon-body/prepareCartoonFaceDriver.ts) | [prepareCartoonFaceDriver](../../packages/render/src/internal/polygon-body/prepareCartoonFaceDriver.test.ts) | – | `c835b94d16` | – | Inspect an animated face and unchanged frames |

### C. Human contact regression

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4873](https://github.com/samchon/automovie/issues/4873) | [Handling](../../packages/motions/src/handling/AutoMovieMotionHumanHandling.ts) | [Handling](../../packages/motions/src/handling/AutoMovieMotionHumanHandling.test.ts) | 1 | – | – | Check object custody and arm clearance |
| [#4892](https://github.com/samchon/automovie/issues/4892) | [stretchSelfContact](../../packages/motions/src/internal/stretching/stretchSelfContact.ts) | [Stretching](../../packages/motions/src/exercise/AutoMovieMotionHumanStretching.test.ts) | 2 | – | – | Check crossed arm, quadriceps and tree contacts |
| [#4896](https://github.com/samchon/automovie/issues/4896) | [pushPull](../../packages/motions/src/internal/push-pull/pushPull.ts) | [sceneChecks](../../gallery/src/checks/sceneChecks.test.ts) | – | – | – | Compare a stationary press with a moving drag |
| [#4904](https://github.com/samchon/automovie/issues/4904) | [prepareShakenHandshake](../../packages/motions/src/internal/partner-exchange/prepareShakenHandshake.ts) | [ExchangeShake](../../packages/motions/src/handling/AutoMovieMotionHumanExchangeShake.test.ts) | – | – | – | Vary both statures and compare palm contacts |
| [#4987](https://github.com/samchon/automovie/issues/4987) | [Base](../../packages/motions/src/authoring/AutoMovieMotionHumanBase.ts) | [Base](../../packages/motions/src/authoring/AutoMovieMotionHumanBase.test.ts) | 3 | `8e799e6ca2` | – | Retain custody through every affected base and travel |
| [#4998](https://github.com/samchon/automovie/issues/4998) | [seatedTransitionsCrossAnkleOverKnee](../../packages/motions/src/internal/seated-transitions/seatedTransitionsCrossAnkleOverKnee.ts) | [seatedTransitionsCrossAnkleOverKnee](../../packages/motions/src/internal/seated-transitions/seatedTransitionsCrossAnkleOverKnee.test.ts) | 2 | `566bea1d4c` | – | Check ankle contact against knee |

### W. Transfers and assisted movement

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4003](https://github.com/samchon/automovie/issues/4003) | [ToolUse](../../packages/motions/src/handling/AutoMovieMotionHumanToolUse.ts) | [ToolUse](../../packages/motions/src/handling/AutoMovieMotionHumanToolUse.test.ts) | 1 | – | – | Vary tool height and supporting posture |
| [#4849](https://github.com/samchon/automovie/issues/4849) | [Wardrobe](../../packages/motions/src/dressing/AutoMovieMotionHumanWardrobe.ts) | [Wardrobe](../../packages/motions/src/dressing/AutoMovieMotionHumanWardrobe.test.ts) | 3 | – | – | Exercise all four seated shoe changes |
| [#4964](https://github.com/samchon/automovie/issues/4964) | [Textile](../../packages/motions/src/everyday/AutoMovieMotionHumanTextile.ts) | [Textile](../../packages/motions/src/everyday/AutoMovieMotionHumanTextile.test.ts) | 3 | – | – | Track custody through the cloth and rope actions |
| [#4966](https://github.com/samchon/automovie/issues/4966) | [HumanAidWalk](../../packages/motions/src/internal/mobility-aids/support-steps/HumanAidWalk.ts) | [HumanAidWalk](../../packages/motions/src/internal/mobility-aids/support-steps/HumanAidWalk.test.ts) | – | – | – | Verify shared aid motion and bracing |
| [#4974](https://github.com/samchon/automovie/issues/4974) | [prepareWardrobeJacketOn](../../packages/motions/src/internal/wardrobe/prepareWardrobeJacketOn.ts) | [Wardrobe](../../packages/motions/src/dressing/AutoMovieMotionHumanWardrobe.test.ts) | 3 | – | – | Verify both sleeves and prop transfer |
| [#4975](https://github.com/samchon/automovie/issues/4975) | [Carrier](../../packages/motions/src/carrier/AutoMovieMotionHumanCarrier.ts) | [Carrier](../../packages/motions/src/carrier/AutoMovieMotionHumanCarrier.test.ts) | – | – | – | Match approach end to both handles |
| [#4976](https://github.com/samchon/automovie/issues/4976) | [prepareSupportWalk](../../packages/motions/src/internal/coupled-choreography/prepareSupportWalk.ts) | [humanCoupledSupportWalk](../../packages/motions/src/internal/coupled-choreography/humanCoupledSupportWalk.test.ts) | 1 | `e3389bffd0` | – | Use helpers of different builds |
| [#4977](https://github.com/samchon/automovie/issues/4977) | [prepareSeatedShift](../../packages/motions/src/internal/seated-transitions/prepareSeatedShift.ts) | [prepareSeatedShift](../../packages/motions/src/internal/seated-transitions/prepareSeatedShift.test.ts) | – | – | – | Check first unweighting and reported time |
| [#4984](https://github.com/samchon/automovie/issues/4984) | [Carrier](../../packages/motions/src/carrier/AutoMovieMotionHumanCarrier.ts) | [Carrier](../../packages/motions/src/carrier/AutoMovieMotionHumanCarrier.test.ts) | – | – | – | Verify both grips and bench transfer |
| [#4991](https://github.com/samchon/automovie/issues/4991) | [stairsCases](../../packages/motions/src/executable/cases/stairsCases.ts) | [stairsCaseBoxes](../../packages/motions/src/executable/cases/internal/stairsCaseBoxes.test.ts) | – | `74d074e70a` | – | Check all 42 flights and refusal isolation in capture |
| [#4995](https://github.com/samchon/automovie/issues/4995) | [prepareHumanKnitStitch](../../packages/motions/src/internal/textile-actions/prepareHumanKnitStitch.ts) | [prepareHumanKnitStitch](../../packages/motions/src/internal/textile-actions/prepareHumanKnitStitch.test.ts) | – | – | – | Check both needles at the working distance |

### T. Exercise and locomotion

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#3985](https://github.com/samchon/automovie/issues/3985) | [Ritual](../../packages/motions/src/everyday/AutoMovieMotionHumanRitual.ts) | [Ritual](../../packages/motions/src/everyday/AutoMovieMotionHumanRitual.test.ts) | – | `5abc1598e6` | – | Check all four prayer transitions |
| [#4885](https://github.com/samchon/automovie/issues/4885) | [Workout](../../packages/motions/src/exercise/AutoMovieMotionHumanWorkout.ts) | [Workout](../../packages/motions/src/exercise/AutoMovieMotionHumanWorkout.test.ts) | – | `8139e7d7d2` | – | Replay exercise and dance variants |
| [#4895](https://github.com/samchon/automovie/issues/4895) | [prepareSprintStart](../../packages/motions/src/internal/sprint-start/prepareSprintStart.ts) | [sprintStartSetHands](../../packages/motions/src/internal/sprint-start/sprintStartSetHands.test.ts) | – | `6ee83dbbd5` | #4905 | Trace both arms on descent |
| [#4914](https://github.com/samchon/automovie/issues/4914) | [prepareHumanTiptoe](../../packages/motions/src/internal/gait-actions/prepareHumanTiptoe.ts) | [Tiptoe](../../packages/motions/src/locomotion/AutoMovieMotionHumanTiptoe.test.ts) | – | – | – | Measure forefoot support in travel |
| [#4920](https://github.com/samchon/automovie/issues/4920) | [stretch](../../packages/motions/src/internal/stretching/stretch.ts) | [Stretching](../../packages/motions/src/exercise/AutoMovieMotionHumanStretching.test.ts) | 2 | – | – | Verify overhead side stretch through the public entry |
| [#4923](https://github.com/samchon/automovie/issues/4923) | [prepareWorkoutDance](../../packages/motions/src/internal/dance-choreography/prepareWorkoutDance.ts) | [Workout](../../packages/motions/src/exercise/AutoMovieMotionHumanWorkout.test.ts) | – | `c95d4d5ba4` | – | Check sway rhythm and planted feet |
| [#4924](https://github.com/samchon/automovie/issues/4924) | [SCENES_GYM](../../gallery/src/scenes/data/SCENES_GYM.ts) | [prepareStandingExercise](../../packages/motions/src/internal/workout-planning/prepareStandingExercise.test.ts) | 3 | `8139e7d7d2` | – | Compare all six drills and their foot timing |
| [#4925](https://github.com/samchon/automovie/issues/4925) | [SCENES_WORKOUT](../../gallery/src/scenes/data/SCENES_WORKOUT.ts) | [Workout](../../packages/motions/src/exercise/AutoMovieMotionHumanWorkout.test.ts) | – | `c5eba903f4` | – | Keep wall support through the hold |
| [#4926](https://github.com/samchon/automovie/issues/4926) | [Workout](../../packages/motions/src/exercise/AutoMovieMotionHumanWorkout.ts) | [GymMachine](../../packages/motions/src/exercise/AutoMovieMotionHumanGymMachine.test.ts) | 1 | `94f1df480a` | – | Check load and machine contact |
| [#4927](https://github.com/samchon/automovie/issues/4927) | [Mat](../../packages/motions/src/exercise/AutoMovieMotionHumanMat.ts) | [Mat](../../packages/motions/src/exercise/AutoMovieMotionHumanMat.test.ts) | 6 | `cca8e0bbdf` | – | Compare all push-up variants by support interval |
| [#4928](https://github.com/samchon/automovie/issues/4928) | [Mat](../../packages/motions/src/exercise/AutoMovieMotionHumanMat.ts) | [Mat](../../packages/motions/src/exercise/AutoMovieMotionHumanMat.test.ts) | 6 | `cca8e0bbdf` | – | Check side support, hip alignment and yoga transitions |
| [#4929](https://github.com/samchon/automovie/issues/4929) | [Stretching](../../packages/motions/src/exercise/AutoMovieMotionHumanStretching.ts) | [Stretching](../../packages/motions/src/exercise/AutoMovieMotionHumanStretching.test.ts) | 2 | `f243ca79ac` | – | Verify support and joint limits through each stretch |
| [#4930](https://github.com/samchon/automovie/issues/4930) | [tumblingCourse](../../gallery/src/scenes/data/tumblingCourse.ts) | [GymnasticsTumble](../../packages/motions/src/sport/AutoMovieMotionHumanGymnasticsTumble.test.ts) | – | `c8df1d9861` | #3873, #3875 | Check both sides, contact order and landing |
| [#4962](https://github.com/samchon/automovie/issues/4962) | [Terrain](../../packages/motions/src/terrain/AutoMovieMotionHumanTerrain.ts) | [Ledge](../../packages/motions/src/climbing/AutoMovieMotionHumanLedge.test.ts) | 1 | – | – | Join vault and climb to the exit |
| [#4969](https://github.com/samchon/automovie/issues/4969) | [Gymnastics](../../packages/motions/src/sport/AutoMovieMotionHumanGymnastics.ts) | [Gymnastics](../../packages/motions/src/sport/AutoMovieMotionHumanGymnastics.test.ts) | – | `9e0173e49a` | – | Check both palms throughout inversion |
| [#5004](https://github.com/samchon/automovie/issues/5004) | [prepareSprintStart](../../packages/motions/src/internal/sprint-start/prepareSprintStart.ts) | [prepareSprintStart](../../packages/motions/src/internal/sprint-start/prepareSprintStart.test.ts) | – | `6ee83dbbd5` | – | Check small-body fit residuals and bearing selection |
| [#5080](https://github.com/samchon/automovie/issues/5080) | [Workout](../../packages/motions/src/exercise/AutoMovieMotionHumanWorkout.ts) | [Workout](../../packages/motions/src/exercise/AutoMovieMotionHumanWorkout.test.ts) | – | – | – | Check removal across exports and callers |

### G. Everyday gestures and props

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4869](https://github.com/samchon/automovie/issues/4869) | [Touch](../../packages/motions/src/touch/AutoMovieMotionHumanTouch.ts) | [Touch](../../packages/motions/src/touch/AutoMovieMotionHumanTouch.test.ts) | 1 | `534d709eee` | – | Check actual contact on the named region |
| [#4886](https://github.com/samchon/automovie/issues/4886) | [Face](../../packages/motions/src/everyday/AutoMovieMotionHumanFace.ts) | [Face](../../packages/motions/src/everyday/AutoMovieMotionHumanFace.test.ts) | 8 | `4e06b0bc16` | – | Match public hand-to-face tasks |
| [#4901](https://github.com/samchon/automovie/issues/4901) | [Tasks](../../packages/motions/src/tasks/AutoMovieMotionHumanTasks.ts) | [Tasks](../../packages/motions/src/tasks/AutoMovieMotionHumanTasks.test.ts) | – | – | – | Retain grip across the five held-tool traces |
| [#4912](https://github.com/samchon/automovie/issues/4912) | [Face](../../packages/motions/src/everyday/AutoMovieMotionHumanFace.ts) | [Face](../../packages/motions/src/everyday/AutoMovieMotionHumanFace.test.ts) | 8 | `4e06b0bc16` | – | Check phone and camera use with held props |
| [#4913](https://github.com/samchon/automovie/issues/4913) | [Face](../../packages/motions/src/everyday/AutoMovieMotionHumanFace.ts) | [Face](../../packages/motions/src/everyday/AutoMovieMotionHumanFace.test.ts) | 8 | `4e06b0bc16` | – | Verify contact on every named facial region |
| [#4916](https://github.com/samchon/automovie/issues/4916) | [PropActs](../../packages/motions/src/handling/AutoMovieMotionHumanPropActs.ts) | [PropActs](../../packages/motions/src/handling/AutoMovieMotionHumanPropActs.test.ts) | 1 | – | – | Compare real and mimed tosses |
| [#4917](https://github.com/samchon/automovie/issues/4917) | [Carrying](../../packages/motions/src/carrying/AutoMovieMotionHumanCarrying.ts) | [Carrying](../../packages/motions/src/carrying/AutoMovieMotionHumanCarrying.test.ts) | – | `e0f3224f62` | – | Real props are used. Reconcile unnamed loads |
| [#4918](https://github.com/samchon/automovie/issues/4918) | [SCENES_HOUSEHOLD](../../gallery/src/scenes/data/SCENES_HOUSEHOLD.ts) | [Household](../../packages/motions/src/daily/AutoMovieMotionHumanHousehold.test.ts) | 1 | `b797a5196b` | – | Keep both grips through the stroke |
| [#4944](https://github.com/samchon/automovie/issues/4944) | [SCENES_INTERACTION](../../gallery/src/scenes/data/SCENES_INTERACTION.ts) | [sceneChecks](../../gallery/src/checks/sceneChecks.test.ts) | – | – | – | Measure travel under load |
| [#4957](https://github.com/samchon/automovie/issues/4957) | [UtensilTasks](../../packages/motions/src/tasks/AutoMovieMotionHumanUtensilTasks.ts) | [UtensilTasks](../../packages/motions/src/tasks/AutoMovieMotionHumanUtensilTasks.test.ts) | – | `3c47f6a7f2` | – | Track utensils to mouth |
| [#4959](https://github.com/samchon/automovie/issues/4959) | [SCENES_PLANNED](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | [sceneChecks](../../gallery/src/checks/sceneChecks.test.ts) | – | `2ac61d6e0c` | – | Check van, pickup and bonnet states |
| [#4963](https://github.com/samchon/automovie/issues/4963) | [FingerActs](../../packages/motions/src/handling/AutoMovieMotionHumanFingerActs.ts) | [FingerActs](../../packages/motions/src/handling/AutoMovieMotionHumanFingerActs.test.ts) | – | `a6a14df90e` | – | Check tool, key and string contacts |

### M. Partner and group motion

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#3974](https://github.com/samchon/automovie/issues/3974) | [prepareHumanEscortAction](../../packages/motions/src/internal/gait-actions/prepareHumanEscortAction.ts) | [prepareHumanPerformanceCuffHandoff](../../packages/motions/src/internal/human-performance-reading/prepareHumanPerformanceCuffHandoff.test.ts) | – | – | – | Replay every initial posture and role |
| [#4002](https://github.com/samchon/automovie/issues/4002) | [Hostage](../../packages/motions/src/grappling/AutoMovieMotionHumanHostage.ts) | [Hostage](../../packages/motions/src/grappling/AutoMovieMotionHumanHostage.test.ts) | 1 | – | – | Find a complete scene for each role |
| [#4871](https://github.com/samchon/automovie/issues/4871) | [knockdown](../../packages/motions/src/internal/human-reaction/reactionTemplates-motion/knockdown.ts) | [Reaction](../../packages/motions/src/reaction/AutoMovieMotionHumanReaction.test.ts) | 2 | `36413a87c2` | – | Check seat and feet at landing across bodies |
| [#4872](https://github.com/samchon/automovie/issues/4872) | [Strike](../../packages/motions/src/striking/AutoMovieMotionHumanStrike.ts) | [StrikeKick](../../packages/motions/src/striking/AutoMovieMotionHumanStrikeKick.test.ts) | 2 | `6e217cc444` | – | Check support slip outside the pivot against 5 mm |
| [#4878](https://github.com/samchon/automovie/issues/4878) | [readVirtualHumanGuardContact](../../packages/motions/src/internal/guard-pose/readVirtualHumanGuardContact.ts) | [readVirtualHumanGuardContact](../../packages/motions/src/internal/guard-pose/readVirtualHumanGuardContact.test.ts) | – | – | – | Verify shadow line, limb and explicit range |
| [#4880](https://github.com/samchon/automovie/issues/4880) | [Strike](../../packages/motions/src/striking/AutoMovieMotionHumanStrike.ts) | [StrikeKick](../../packages/motions/src/striking/AutoMovieMotionHumanStrikeKick.test.ts) | 2 | `b576fa3c61` | – | Check the outcome and event per accuracy. The named planKick test path is absent |
| [#4881](https://github.com/samchon/automovie/issues/4881) | [Strike](../../packages/motions/src/striking/AutoMovieMotionHumanStrike.ts) | [prepareHumanStrikeDefend](../../packages/motions/src/internal/striking-actions/prepareHumanStrikeDefend.test.ts) | 1 | `6c340319a7` | – | Verify early and late responses |
| [#4900](https://github.com/samchon/automovie/issues/4900) | [Meeting](../../packages/motions/src/authoring/AutoMovieMotionHumanMeeting.ts) | [Meeting](../../packages/motions/src/authoring/AutoMovieMotionHumanMeeting.test.ts) | 2 | – | – | Read the partner across simultaneous contact |
| [#4908](https://github.com/samchon/automovie/issues/4908) | [Grappling](../../packages/motions/src/grappling/AutoMovieMotionHumanGrappling.ts) | [Grappling](../../packages/motions/src/grappling/AutoMovieMotionHumanGrappling.test.ts) | 1 | `b576fa3c61` | – | Observe both roles through the clinch |
| [#4922](https://github.com/samchon/automovie/issues/4922) | [SCENES_PARTNER](../../gallery/src/scenes/data/SCENES_PARTNER.ts) | [Social](../../packages/motions/src/touch/AutoMovieMotionHumanSocial.test.ts) | – | – | #3879 | Check shared timing across both dance roles |
| [#4936](https://github.com/samchon/automovie/issues/4936) | [StageFight](../../packages/motions/src/striking/AutoMovieMotionHumanStageFight.ts) | [StageFight](../../packages/motions/src/striking/AutoMovieMotionHumanStageFight.test.ts) | 4 | `0c919ed04c` | – | Compare event timing across roles |
| [#4937](https://github.com/samchon/automovie/issues/4937) | [Grappling](../../packages/motions/src/grappling/AutoMovieMotionHumanGrappling.ts) | [Grappling](../../packages/motions/src/grappling/AutoMovieMotionHumanGrappling.test.ts) | 1 | `b576fa3c61` | – | Check continuity of partner contact |
| [#4938](https://github.com/samchon/automovie/issues/4938) | [StageFight](../../packages/motions/src/striking/AutoMovieMotionHumanStageFight.ts) | [StageFight](../../packages/motions/src/striking/AutoMovieMotionHumanStageFight.test.ts) | 4 | `b576fa3c61` | – | Track displacement through recovery |
| [#4939](https://github.com/samchon/automovie/issues/4939) | [StageFight](../../packages/motions/src/striking/AutoMovieMotionHumanStageFight.ts) | [StageFight](../../packages/motions/src/striking/AutoMovieMotionHumanStageFight.test.ts) | 4 | `b576fa3c61` | – | Verify the staged prop scene |
| [#4940](https://github.com/samchon/automovie/issues/4940) | [Reaction](../../packages/motions/src/reaction/AutoMovieMotionHumanReaction.ts) | [Reaction](../../packages/motions/src/reaction/AutoMovieMotionHumanReaction.test.ts) | 2 | `8df1eeb04b` | – | Match reaction to the partner event |
| [#4941](https://github.com/samchon/automovie/issues/4941) | [Reaction](../../packages/motions/src/reaction/AutoMovieMotionHumanReaction.ts) | [Reaction](../../packages/motions/src/reaction/AutoMovieMotionHumanReaction.test.ts) | 2 | `0c919ed04c` | – | Sweep the staged reaction variants |
| [#4942](https://github.com/samchon/automovie/issues/4942) | [SCENES_PLANNED](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | [Grappling](../../packages/motions/src/grappling/AutoMovieMotionHumanGrappling.test.ts) | 1 | `c5eba903f4` | – | Replay paired calls at lines 1213 and 1216 and verify all required variants |
| [#4943](https://github.com/samchon/automovie/issues/4943) | [Fencing](../../packages/motions/src/striking/AutoMovieMotionHumanFencing.ts) | [Fencing](../../packages/motions/src/striking/AutoMovieMotionHumanFencing.test.ts) | 3 | – | – | Check paired scene coverage |
| [#4945](https://github.com/samchon/automovie/issues/4945) | [Social](../../packages/motions/src/touch/AutoMovieMotionHumanSocial.ts) | [ArmWrestle](../../packages/motions/src/touch/AutoMovieMotionHumanArmWrestle.test.ts) | 1 | `9b256c4c02` | – | Exercise each seated role |
| [#4947](https://github.com/samchon/automovie/issues/4947) | [MartialArt](../../packages/motions/src/sport/AutoMovieMotionHumanMartialArt.ts) | [MartialArt](../../packages/motions/src/sport/AutoMovieMotionHumanMartialArt.test.ts) | – | `64959d547e` | – | Replay all forms and entry poses |
| [#4960](https://github.com/samchon/automovie/issues/4960) | [Reaction](../../packages/motions/src/reaction/AutoMovieMotionHumanReaction.ts) | [IceSlip](../../packages/motions/src/reaction/AutoMovieMotionHumanIceSlip.test.ts) | 1 | `0c919ed04c` | – | Exercise balance recovery on moving support |
| [#4973](https://github.com/samchon/automovie/issues/4973) | [Reach](../../packages/motions/src/authoring/AutoMovieMotionHumanReach.ts) | [Reach](../../packages/motions/src/authoring/AutoMovieMotionHumanReach.test.ts) | 11 | – | #4902 | Preserve the authored off-axis point |
| [#4979](https://github.com/samchon/automovie/issues/4979) | [Reach](../../packages/motions/src/authoring/AutoMovieMotionHumanReach.ts) | [Reach](../../packages/motions/src/authoring/AutoMovieMotionHumanReach.test.ts) | 11 | – | – | Trace the contact path onto the selected transport |
| [#5110](https://github.com/samchon/automovie/issues/5110) | [prepareGroupReaction](../../packages/motions/src/internal/group/prepareGroupReaction.ts) | [Group](../../packages/motions/src/authoring/AutoMovieMotionHumanGroup.test.ts) | – | – | – | Pair moving focus with the Court guard case |
| [#5111](https://github.com/samchon/automovie/issues/5111) | [prepareHumanTravelAvoidance](../../packages/motions/src/internal/travel-clearance/prepareHumanTravelAvoidance.ts) | [Gait](../../packages/motions/src/locomotion/AutoMovieMotionHumanGait.test.ts) | 4 | – | – | Replay clearance, blocked arrival and unchanged travel |

### J. Sports and staged action

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4915](https://github.com/samchon/automovie/issues/4915) | [Throwing](../../packages/motions/src/sport/AutoMovieMotionHumanThrowing.ts) | [Throwing](../../packages/motions/src/sport/AutoMovieMotionHumanThrowing.test.ts) | 3 | – | – | Verify two-hand release and reception |
| [#4919](https://github.com/samchon/automovie/issues/4919) | [flightPrepareWaterEntry](../../packages/motions/src/internal/flight/flightPrepareWaterEntry.ts) | [waterEntrySupport](../../packages/motions/src/internal/flight/waterEntrySupport.test.ts) | – | – | – | Verify the transition to an immersed base |
| [#4921](https://github.com/samchon/automovie/issues/4921) | [planKickBall](../../packages/motions/src/internal/ball-sport/kick-ball/planKickBall.ts) | [Sport](../../packages/motions/src/sport/AutoMovieMotionHumanSport.test.ts) | 7 | `417b2feaf7` | #3882 | Play both sides through reception |
| [#4931](https://github.com/samchon/automovie/issues/4931) | [Sport](../../packages/motions/src/sport/AutoMovieMotionHumanSport.ts) | [SportFosbury](../../packages/motions/src/sport/AutoMovieMotionHumanSportFosbury.test.ts) | – | – | #3872 | Include the second event in the sweep |
| [#4932](https://github.com/samchon/automovie/issues/4932) | [prepareRelayPass](../../packages/motions/src/internal/relay-pass/prepareRelayPass.ts) | [Sport](../../packages/motions/src/sport/AutoMovieMotionHumanSport.test.ts) | 7 | `6f2fb7369c` | #3870 | Check both athletes and continuous baton custody |
| [#4933](https://github.com/samchon/automovie/issues/4933) | [sportAddress](../../gallery/src/scenes/data/sportAddress.ts) | [courtStroke](../../packages/motions/src/internal/racket-stroke/courtStroke.test.ts) | 2 | `c8df1d9861` | #3885, #3886, #3887, #3888, #3890 | Check the full point across racket and club sports |
| [#4934](https://github.com/samchon/automovie/issues/4934) | [SCENES_GAMES](../../gallery/src/scenes/data/SCENES_GAMES.ts) | [Sport](../../packages/motions/src/sport/AutoMovieMotionHumanSport.test.ts) | 7 | `6f2fb7369c` | #3883 | Verify one ball across the exchange |
| [#4935](https://github.com/samchon/automovie/issues/4935) | [sportAddress](../../gallery/src/scenes/data/sportAddress.ts) | [SportGrounder](../../packages/motions/src/sport/AutoMovieMotionHumanSportGrounder.test.ts) | – | `c8df1d9861` | #3884 | Check the whole play after a hit or miss |
| [#4949](https://github.com/samchon/automovie/issues/4949) | [SCENES_PLANNED](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | [SceneStatus](../../gallery/src/scenes/package/SceneStatus.test.ts) | – | – | #3719 | Two empty scenes at lines 411 and 426 |
| [#4951](https://github.com/samchon/automovie/issues/4951) | [SCENES_PLANNED](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | [SceneStatus](../../gallery/src/scenes/package/SceneStatus.test.ts) | – | – | #3868 | Empty shared scene at line 634 |
| [#4952](https://github.com/samchon/automovie/issues/4952) | [SCENES_PLANNED](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | [SceneStatus](../../gallery/src/scenes/package/SceneStatus.test.ts) | – | – | #3718 | Empty scene at line 574 |
| [#4953](https://github.com/samchon/automovie/issues/4953) | [SCENES_PLANNED](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | [SceneStatus](../../gallery/src/scenes/package/SceneStatus.test.ts) | – | – | #3715 | Check prop continuity in the staged scene |
| [#4954](https://github.com/samchon/automovie/issues/4954) | [AquaticCrew](../../packages/motions/src/authoring/AutoMovieMotionHumanAquaticCrew.ts) | [AquaticCrew](../../packages/motions/src/authoring/AutoMovieMotionHumanAquaticCrew.test.ts) | 1 | `750428e1ac` | – | Check both roles against swell |
| [#4955](https://github.com/samchon/automovie/issues/4955) | [SCENES_PLANNED](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | [SceneStatus](../../gallery/src/scenes/package/SceneStatus.test.ts) | – | – | – | Empty scene at line 665 |
| [#4961](https://github.com/samchon/automovie/issues/4961) | [Aerial](../../packages/motions/src/airborne/AutoMovieMotionHumanAerial.ts) | [AerialDive](../../packages/motions/src/airborne/AutoMovieMotionHumanAerialDive.test.ts) | – | `dad3566bed` | – | Vary aerial rotation and landing |
| [#4965](https://github.com/samchon/automovie/issues/4965) | [Sport](../../packages/motions/src/sport/AutoMovieMotionHumanSport.ts) | [SportGroundDefense](../../packages/motions/src/sport/AutoMovieMotionHumanSportGroundDefense.test.ts) | 1 | `358e30561b` | – | Check the reception and goalkeeper outcome |
| [#4986](https://github.com/samchon/automovie/issues/4986) | [Court](../../packages/motions/src/sport/AutoMovieMotionHumanCourt.ts) | [Court](../../packages/motions/src/sport/AutoMovieMotionHumanCourt.test.ts) | 2 | `6f2fb7369c` | #3880, #3881 | Follow the ball across the entire possession |

### N. Combined actor and entity scenes

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4946](https://github.com/samchon/automovie/issues/4946) | [SCENES_PARTNER](../../gallery/src/scenes/data/SCENES_PARTNER.ts) | [SceneStatus](../../gallery/src/scenes/package/SceneStatus.test.ts) | – | – | #3962 | Establish whether the replacement scene covers the request |
| [#4950](https://github.com/samchon/automovie/issues/4950) | [SCENES_PLANNED](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | [SceneStatus](../../gallery/src/scenes/package/SceneStatus.test.ts) | – | – | #3708, #3867 | Two empty scenes at lines 560 and 649 |
| [#4958](https://github.com/samchon/automovie/issues/4958) | [SCENES_PLANNED](../../gallery/src/scenes/data/SCENES_PLANNED.ts) | [AnimalLeading](../../packages/motions/src/carrier/AutoMovieMotionHumanAnimalLeading.test.ts) | – | – | – | Check dog and ox attachment timing |
| [#5099](https://github.com/samchon/automovie/issues/5099) | [SCENES_ENTITY](../../gallery/src/scenes/data/SCENES_ENTITY.ts) | [SCENES_ENTITY](../../gallery/src/scenes/data/SCENES_ENTITY.test.ts) | 2 | `6ba861e9d2` | – | Reconcile unstaged laws with available entities |
| [#5100](https://github.com/samchon/automovie/issues/5100) | [SCENES_ENTITY](../../gallery/src/scenes/data/SCENES_ENTITY.ts) | [SCENES_ENTITY](../../gallery/src/scenes/data/SCENES_ENTITY.test.ts) | 2 | `6ba861e9d2` | – | Check each legged law in playback |

### I. Inspection and capture

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#3534](https://github.com/samchon/automovie/issues/3534) | [planCaptureLayout](../../packages/render/src/internal/capture-layout/planCaptureLayout.ts) | [planCaptureLayout](../../packages/render/src/internal/capture-layout/planCaptureLayout.test.ts) | – | `8ca3b16ec3` | – | Reader budget across sheets and captions |
| [#3542](https://github.com/samchon/automovie/issues/3542) | [drawPoseCoco18Pass](../../packages/render/src/internal/render-modes/drawPoseCoco18Pass.ts) | [drawRelativeDepthPass](../../packages/render/src/internal/render-modes/drawRelativeDepthPass.test.ts) | – | `b08276c4a0` | – | Pose and relative depth against control inputs |
| [#4861](https://github.com/samchon/automovie/issues/4861) | [listMotionCaptureCases](../../packages/motions/src/executable/cases/listMotionCaptureCases.ts) | [markMotionCaptureCase](../../packages/motions/src/internal/capture/markMotionCaptureCase.test.ts) | – | `e206370044` | – | Enumerate and capture the shipped families |
| [#4981](https://github.com/samchon/automovie/issues/4981) | [syncPersistentCollisionWorld](../../packages/render/src/internal/collision-inspection/syncPersistentCollisionWorld.ts) | [persistentCollisionWorld](../../packages/render/src/internal/collision-inspection/persistentCollisionWorld.test.ts) | – | `9e5c91b744` | – | Compare reflected copies and exclusions |
| [#4982](https://github.com/samchon/automovie/issues/4982) | [queueDrawSubmission](../../packages/render/src/internal/draw-session/queueDrawSubmission.ts) | [queueDrawSubmission](../../packages/render/src/internal/draw-session/queueDrawSubmission.test.ts) | – | `e82a6668f1` | – | Measure real Chromium cost on an allowed workload |
| [#5030](https://github.com/samchon/automovie/issues/5030) | [IAutoMovieCaptureRecordDrawnCell](../../packages/interface/src/render/IAutoMovieCaptureRecordDrawnCell.ts) | [inspectProductionCheckCapture](../../packages/host/src/internal/production/check/inspectProductionCheckCapture.test.ts) | – | `f8f2bf1805` | – | Require the stored digest and reject stale fields |
| [#5067](https://github.com/samchon/automovie/issues/5067) | [syncPersistentCollisionWorld](../../packages/render/src/internal/collision-inspection/syncPersistentCollisionWorld.ts) | [persistentCollisionWorld](../../packages/render/src/internal/collision-inspection/persistentCollisionWorld.test.ts) | – | `730a1fab8e` | – | Edit a material in place between reads |
| [#5105](https://github.com/samchon/automovie/issues/5105) | [renderVideoImplementation](../../packages/host/src/internal/render/renderVideoImplementation.ts) | [renderVideoImplementation](../../packages/host/src/internal/render/renderVideoImplementation.test.ts) | – | `8a4e2b4e03` | – | Time the three-second draft against 15 s and inspect slow review |
| [#5106](https://github.com/samchon/automovie/issues/5106) | [precheckFilmCamera](../../packages/render/src/internal/camera-inspection/precheckFilmCamera.ts) | [precheckCamera](../../packages/render/src/internal/camera-inspection/precheckCamera.test.ts) | – | `0b06746556` | – | Verify sample times, blockers and camera diagnostics |
| [#5109](https://github.com/samchon/automovie/issues/5109) | [readHumanActingRhythm](../../packages/motions/src/internal/human-motion-verdict/readHumanActingRhythm.ts) | [projectMotionDiagnostics](../../packages/render/src/internal/production-admission/projectMotionDiagnostics.test.ts) | – | `25914aca51` | – | Separate expected contact and blocking overlap from rhythm |

### X. Installed SDK and scaffold checks

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#5064](https://github.com/samchon/automovie/issues/5064) | [test-run.yml](../../.github/workflows/test-run.yml) | [template_instructions_cite_public_names](../../test/src/integration/template-instructions/test_integration_template_instructions_cite_public_names.ts) | Failed | `bd14446dfc` | – | Validate installed references after regeneration |
| [#5068](https://github.com/samchon/automovie/issues/5068) | [test-run.yml](../../.github/workflows/test-run.yml) | [production_check_native_module_verification](../../test/src/integration/production-check/test_integration_production_check_native_module_verification.ts) | 2/4 passed | `6c2901ad8e` | – | Run all four scenarios together after local repairs |
| [#5112](https://github.com/samchon/automovie/issues/5112) | [scene-recipes.md](../../packages/template/scaffold/instructions/.agents/skills/motion/compose/scene-recipes.md) | [template_instructions_cite_public_names](../../test/src/integration/template-instructions/test_integration_template_instructions_cite_public_names.ts) | Failed | `b6dd8f3815` | – | Exercise published examples from a fresh installation |

### Y. Gallery coverage and bake

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#4862](https://github.com/samchon/automovie/issues/4862) | [MotionInventory](../../gallery/src/motions/package/MotionInventory.ts) | [MotionInventory](../../gallery/src/motions/package/MotionInventory.test.ts) | 1 | `c8df1d9861` | – | Trace each vocabulary item through a public call |
| [#4882](https://github.com/samchon/automovie/issues/4882) | [SCENES](../../gallery/src/scenes/SCENES.ts) | [SceneStatus](../../gallery/src/scenes/package/SceneStatus.test.ts) | – | – | – | Reconcile scene use with the action registry |
| [#4948](https://github.com/samchon/automovie/issues/4948) | [MotionInventory](../../gallery/src/motions/package/MotionInventory.ts) | [SceneStatus](../../gallery/src/scenes/package/SceneStatus.test.ts) | – | `c8df1d9861` | – | Reconcile all 59 children with actual takes |
| [#5008](https://github.com/samchon/automovie/issues/5008) | [sceneChecks](../../gallery/src/checks/sceneChecks.ts) | [sceneChecks](../../gallery/src/checks/sceneChecks.test.ts) | – | `01cda045cd` | – | Account for every take including queued work |
| [#5017](https://github.com/samchon/automovie/issues/5017) | [bake](../../website/build/bake.ts) | [sceneChecks](../../gallery/src/checks/sceneChecks.test.ts) | – | `6ba861e9d2` | – | Distinguish failures from undispatched takes |

### Z. Tracker and cleanup review

| Issue | Source | Check | CI | Commit | Inherited | Remaining check |
| --- | --- | --- | --- | --- | --- | --- |
| [#5002](https://github.com/samchon/automovie/issues/5002) | [test-run.yml](../../.github/workflows/test-run.yml) | [build.yml](../../.github/workflows/build.yml) | – | – | – | Check all five workflows on master |
| [#5013](https://github.com/samchon/automovie/issues/5013) | [test-run.yml](../../.github/workflows/test-run.yml) | [website.yml](../../.github/workflows/website.yml) | – | – | – | Verify children and master workflows |
| [#5033](https://github.com/samchon/automovie/issues/5033) | [campaign-cli-startup.yml](https://github.com/samchon/automovie/blob/d583548049/.github/workflows/campaign-cli-startup.yml) | [build.yml](../../.github/workflows/build.yml) | – | `a03c2d022f` | – | Remove campaign jobs and check retained release jobs |
| [#5055](https://github.com/samchon/automovie/issues/5055) | [archetypeCaptureCatalog](../../packages/archetypes/src/executable/internal/archetypeCaptureCatalog.ts) | [archetypeCaptureCatalog](../../packages/archetypes/src/executable/internal/archetypeCaptureCatalog.test.ts) | – | `d84b7ec8e8` | – | Compare all archetypes with the rigging standard |
| [#5101](https://github.com/samchon/automovie/issues/5101) | [test-run.yml](../../.github/workflows/test-run.yml) | [motion_author](../../test/src/fixtures/e2e-template-sdk/test_sdk_motion_author.ts) | – | – | – | Verify all 14 staging children |

## Requests without an issue number

Of 145 dated [request headers](dossier.md#cross-owner-requests), 28 contain no four-digit issue reference. Continuation lines can name issues. The line links preserve the original cases and replies. These are follow-ups within the campaign, with no separate closure count.

| Dossier line | Observation or next check |
| --- | --- |
| [556](dossier.md#L556) | Reconcile the older test job by case name against the seven packages above. Motion still had two setup failures. |
| [574](dossier.md#L574) | #4927 and #4928 need point drift over the whole bearing interval. The Mat file failed six cases and all four mat-work takes stayed queued. |
| [575](dossier.md#L575) | #4993 needs a separate check for simultaneous swings without a declared flight. Preserve the mat entry and exit. |
| [577](dossier.md#L577) | #5031 has a resolver change in `4f1d9289c1`. Recheck the six forms and contact surfaces together. |
| [582](dossier.md#L582) | #4978 shares the 120 s Reach case. The same hand and held-prop test title failed in the hosted job. Time it without dropping cases. |
| [598](dossier.md#L598) | The dossier records a staged prop revision. Match its original refusal and successful replay before drawing a conclusion from the Melee file. |
| [601](dossier.md#L601) | Compare the original take variants with the website job. Shoulder-greeting and knights stayed queued. Stage-brawl logged four failures. |
| [602](dossier.md#L602) | The old scene failures share #4978 and #4962 callers. Boxing-class and low-table-scramble each failed all four variants. |
| [621](dossier.md#L621) | Both named scene families remained queued. Verify the original body sweep separately. |
| [623](dossier.md#L623) | #4872 and #4973 need the same motion captured across builds. The kick suite still failed the round and push case. |
| [624](dossier.md#L624) | The redirected case failed too. Inspect the entry and planted support through the join. |
| [625](dossier.md#L625) | Check the original timing cases against the eight website trajectory errors. The messages alone cannot identify the cause. |
| [629](dossier.md#L629) | #5111 needs the facing-toward arrival measured against 20 mm. The Court run failed its guard and deflection cases. |
| [632](dossier.md#L632) | Both original scenes remained queued. Recheck occupied hands and the successor window under #5114. |
| [633](dossier.md#L633) | The StageFight file failed the paired case. Compare its original body and time with the failing revision. |
| [672](dossier.md#L672) | [Timing](../../packages/interface/src/motion/IAutoMovieMotionJointTiming.ts#L27) now uses `start` and `end`. [Support walk](../../packages/motions/src/internal/coupled-choreography/prepareSupportWalk.ts#L90) reads `end`. This resolves the spelling mismatch only. |
| [699](dossier.md#L699) | Match each recorded scene, body and seed. Low-table-scramble now reported a jump entry failure on four variants. Its previous knee miss remains unverified. |
| [700](dossier.md#L700) | #4881 needs the follow-up reaction synchronized in the composed takes. The defend test file had one failure. |
| [775](dossier.md#L775) | The four Gallery files are tracked. Recheck yoga-class, stretching-circle, partner-dance and cool-down. The first two failed and the other two stayed queued. |
| [779](dossier.md#L779) | Reaction edits `06ee9a147e` and `af3dcd2966` are in the history. Recheck the two queued scenes from line 632. |
| [786](dossier.md#L786) | Five arm solver cases failed. Compare successful and refused timing for the four actions in the request. The three scene families remained queued. |
| [802](dossier.md#L802) | Recapture stairs from the side, the turn, the fold, the crouch and the warrior pose. [Dance turn](../../packages/motions/src/internal/dance-choreography/prepareDanceTurn.ts#L105) now reads the head and carriage defaults. |
| [815](dossier.md#L815) | Separate roundoff from out-of-range poses. Seven legged move cases failed and imprint failed during setup. Include seated, mount and folded swing checks. |
| [816](dossier.md#L816) | Compare frontal tilt, side-view depth and lateral foot support through the lunge, squat and side plank. The side plank case failed on CI. |
| [827](dossier.md#L827) | Check the front view at 1.5–2.0 s. Each elbow must be within 15° of straight and the hands no wider than the shoulders. |
| [829](dossier.md#L829) | Match all six subrequests and the repeated R1–R6 references. [Dance defaults](../../packages/motions/src/authoring/AutoMovieMotionHumanDefaults.ts#L808) and the [presented palm](../../packages/motions/src/internal/reference-frames/readHumanPresentedPalm.ts) exist. Check sled entry, lateral support, CPR and the five household setups as well. |
| [858](dossier.md#L858) | The [capture request table](../../packages/render/docs/capture-requests.md#L62) and [parser](../../packages/host/src/internal/capture/readCaptureHostOptions.ts#L57) both limit backend and timeout to drawn capture. Verify the installed refusals separately. |
| [865](dossier.md#L865) | Recheck the four archetype captures. Distinguish page resource exhaustion from a compiler failure before drawing. Neither yields a visual verdict. |
