# Selective motion and camera reads

[Campaign #5197](https://github.com/samchon/automovie/issues/5197) separates the work needed to admit a clip from the work needed to read it. Both paths retain authored keys and use the existing solvers and interpolants.

## Source contacts

[Issue #5199](https://github.com/samchon/automovie/issues/5199) concerns the source positions read before target correction. [Godot's rest mapping](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/scene/3d/retarget_modifier_3d.cpp#L59-L192) binds rig data separately from pose evaluation. AutoMovie's [source reader](../../packages/core/src/internal/motion-retargeting/prepareContactSources.ts) also needs the clip's ordered key times to decide which branches to compose.

Each rig preparation sorts window boundaries once, opening contacts before an exact key and closing them after it. It gives each distinct set of active bones one index and discards the deduplication map. The schedule has at most two boundaries per hand declaration and one more reader slot than boundaries. Overlaps keep a bone active until its last covering range ends.

Each clip maps those boundaries to the first key at or after a start and the first key strictly after an end. These are the two bounds of [Godot's Span::bisect](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/core/templates/span.h). A point window includes an exact key.

[Ordinary humanoid retargeting](../../packages/core/src/internal/motion-retargeting/retargetingRetargetHumanoidMotion.ts) prepares one clip per call. Before reading poses it binds one [forward kinematics reader](../../packages/core/src/internal/motion-retargeting/prepareEffectors.ts) per active set that covers a key. A window between keys adds no source hand binding. A recurring set reuses its reader within the call. Rig characterization and target solver setup still run.

The reusable `preparePreserveRetargetContacts` entry snapshots all possible bindings up front, including windows that the first clip may miss. This preserves the original rig if its caller later edits rest data. Rebuild the binding when the rig, clinical tables or policy change. Three reads of the same point policy across two key grids should bind just two readers in total, down from six in `45ee0e23eb`. This count applies only when the caller reuses the prepared entry.

Every pose still admits every joint in order, even with no selected bone. Automatic feet stay active throughout. The pass finishes source admission before ground callbacks and visits the ranges in declaration order for [target correction](../../packages/core/src/internal/motion-retargeting/retargetingPreparePreserveRetargetContacts.ts). The first pin sets its position in the list. The last resolvable declaration supplies its chain. The preceding corrected pose remains the continuity reference.

## Camera clips

[Issue #5200](https://github.com/samchon/automovie/issues/5200) follows [Godot's track binding](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/scene/animation/animation_mixer.cpp#L642-L659). [Clip preparation](../../packages/core/src/internal/keyframes/clip-playback/prepareTracks.ts) still admits every track in order and prepares all interpolants. The [camera reader](../../packages/core/src/internal/camera-moves/bindCameraTracks.ts) retains the selected translation and rotation readers, their clocks and the clip time normalizer. A track with fewer than three keys needs no segment search. Missing channels borrow their staged objects. Even with no matching track, a non-null clip passes the query through the same normalizer as full playback. The null clip bypasses it.

## Schedule reads in nested groups

The [rowing scene](../../gallery/src/scenes/data/SCENES_PLANNED.ts) places two seated riders. Each ride ends at the stop event of the scull trajectory. [Cut placement](../../packages/core/src/internal/schedule-placement/prepareScheduleCut.ts) reads that event through the [schedule walk](../../packages/core/src/composition/AutoMovieCoreScheduleWalk.ts). The scene also samples the moving carrier. [Run 49477447920](https://github.com/samchon/automovie/actions/runs/49477447920) does not isolate the cost of these operations or implicate camera and retarget readers.

The [resolver](../../packages/core/src/composition/AutoMovieCoreSchedule.ts) indexes admitted anchors for one walk. It publishes an entry after the second duplicate check because a callback may demand another placement. The two duplicate checks formerly read A(A − 1) prior anchor names for A distinct successful anchors. A plain caller-managed walk still scans its mutable array. The index does not cache realized ends, cue callbacks or event times.

The [Blender dependency evaluator](https://github.com/blender/blender/blob/93044e114a5ba9a8faa154882ad3f6b4e4d2d95c/source/blender/depsgraph/intern/eval/deg_eval.cc#L145-L170) tracks outstanding dependencies. Here the subject bucket retains pending and placing parts until completion. One [ordered pass](../../packages/core/src/internal/schedule-placement/firstOpenSchedulePart.ts) remembers the first placing part for horizon fallback while giving pending parts priority. A nested demand without pending parts reports a cycle if the bucket remains. Resuming an aligned part searches [only new entries](../../packages/core/src/internal/schedule-placement/findPlacedIntent.ts) for its leading intent. Earlier entries can still establish an interruption when the new action starts before the cursor.

At `2749a94be7`, a local Vitest run with two workers passed all 15 tests in the [schedule](../../packages/core/src/composition/AutoMovieCoreSchedule.test.ts), [cut](../../packages/core/src/composition/AutoMovieCoreScheduleCut.test.ts), [status](../../packages/core/src/internal/schedule-placement/firstOpenSchedulePart.test.ts) and [suffix](../../packages/core/src/internal/schedule-placement/findPlacedIntent.test.ts) suites. The nested cue fixture requested the second and third items in a four-event track. It counted five name reads and zero reads of the previously admitted anchor's name. The old code implies sixteen name reads from two full scans per lookup. This comparison counts operations in a fixture. It gives no elapsed time for rowing.

### Rowing call path

The [scull stations](../../packages/archetypes/src/internal/watercraft-geometry/stationDoubleScull.ts) attach working seats to sliders. With that seat state [the rider](../../packages/motions/src/internal/rider-placement/riding/HumanRideHands.ts) uses the sliding catch. The fixed-seat 60 Hz wrist check does not apply. The [vehicle reader](../../gallery/src/playground/package/playgroundVehicleTrajectory.ts) shares its latest sample among same-time queries. Counting each socket as another vehicle evaluation would overstate the work.

The [seated ride](../../packages/motions/src/internal/rider-placement/riding/humanRideRide-operations/prepareHumanRideSeatedRide.ts) instead uses [foot admission](../../packages/motions/src/internal/rider-placement/riding/placeRideFeetAdmit.ts) for explicit foot placement. An uninterrupted pass with the authored 18-second duration and [0.6-second acquisition](../../packages/motions/src/internal/rider-placement/riding/HUMAN_RIDE_TAKE.ts) visits `ceil((18 - 0.6) * 24) + 1 = 419` samples per rider. Each sample checks both soles against the same solved posture. This count is conditional on duration and success. Early refusal and replanning change it.

[Ozz's local-to-model job](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/local_to_model_job.cc#L65-L101) limits traversal by hierarchy. The [core bone demand](../../packages/core/src/internal/kinematics/forward-kinematics/preparePoseDemand.ts) already selects the requested ancestors. Separate the cost of [whole-posture assembly](../../packages/motions/src/internal/body-kinematics/prepareAssembleHumanPosture.ts) from that of [goal selection](../../packages/motions/src/internal/body-kinematics/prepareSelectHumanPostureGoals.ts) and final forward kinematics. A reduced assembly needs the same leg solve order and all attachment, clearance and digit dependencies.

## Focus marks and pacing

The [focus pull](../../packages/core/src/internal/camera-moves/compilePerformShotFocusPull.ts) resolves two marks synchronously. Like [Godot's shared animation bindings](https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/scene/animation/animation_mixer.cpp#L642-L659), both marks can use one [root reader](../../packages/core/src/internal/camera-moves/prepareSampledPoint.ts) per fixed node. A live target resolver can change the borrowed clips or keys, so each fallback then binds independently. Each mark still evaluates its own second. An active object translation overrides motion, and an absent group member ends the read. Defer a potentially masked root and later roots until reached to preserve the first refusal.

The [schedule measurement](../../packages/core/src/composition/AutoMovieCoreSchedule.ts) formerly copied A(A − 1)/2 references for A actions and scanned all N entries for each subject. Group entries by subject in first appearance order and remember the previous classified action per subject. This takes one subject read per entry and O(N) temporary storage. Keep action classification before the gap read, then displacement, presence and idle callbacks in subject order, then camera and cut passes. Sorting for interval unions still costs up to O(N log N).

Schedule playback assigns each subject a dense slot with the [clip sequence](../../packages/core/src/internal/keyframes/clip-playback/prepareClipSequence.ts) first-appearance rule. It captures each immutable span once and borrows entries and states. When starts are ordered and no interval ends before it starts, the first future start excludes the remaining suffix. Unsorted inputs retain supplied order. A late query can still visit every entry to collect active overlaps and latest ended states.

Check [both marks](../../packages/core/src/internal/camera-moves/compilePerformShotFocusPull.test.ts), [reordered reads](../../packages/core/src/internal/camera-moves/prepareSampledPoint.test.ts) and [classification order](../../packages/core/src/composition/AutoMovieCoreSchedule.test.ts) separately. The earlier runs below predate these changes.

## Verification

The six targeted retarget and camera files passed 31 tests at `84c276b886`. [Run 49462658798](https://github.com/samchon/automovie/actions/runs/49462658798) at `bb709b98b4` predates these changes and reports whole takes. It cannot establish either change's elapsed time.

| Fixture | Full evaluation | Selected evaluation |
| --- | --- | --- |
| [Five quarter-second keys](../../packages/core/src/internal/motion-retargeting/prepareEffectors.test.ts), hand at 0.5 s | 5 hand positions | 1 |
| Same keys, hand from 0.3 to 0.4 s | 5 hand positions | 0 |
| [Camera pair on one clock and another node on a second](../../packages/core/src/film/AutoMovieCoreCamera.test.ts) | 3 values, 2 searches per read | 2 values, 1 search |
| Same tracks with three distinct clocks | 3 values, 3 searches per read | 2 values, 2 searches |

Run the [retarget suite](../../packages/core/src/motion/AutoMovieCoreMotionRetargeting.test.ts) with the effector and correction suites. Check joint admission, callback exceptions, warning order and ties against the dense reads. Run the camera suite with the prepared track and full sampler suites. Compare repeated and shuffled queries across exact keys, pre-key holds, negative times and loop seams. Check matched take inputs, durations and outcomes before attributing any change in CI time.
