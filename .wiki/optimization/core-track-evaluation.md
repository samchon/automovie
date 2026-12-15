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

## Verification

These are expected operation counts from the fixtures, pending execution. [Run 49462658798](https://github.com/samchon/automovie/actions/runs/49462658798) at `bb709b98b4` predates these changes and reports whole takes. It cannot establish either change's elapsed time.

| Fixture | Full evaluation | Selected evaluation |
| --- | --- | --- |
| [Five quarter-second keys](../../packages/core/src/internal/motion-retargeting/prepareEffectors.test.ts), hand at 0.5 s | 5 hand positions | 1 |
| Same keys, hand from 0.3 to 0.4 s | 5 hand positions | 0 |
| [Camera pair on one clock and another node on a second](../../packages/core/src/film/AutoMovieCoreCamera.test.ts) | 3 values, 2 searches per read | 2 values, 1 search |
| Same tracks with three distinct clocks | 3 values, 3 searches per read | 2 values, 2 searches |

Run the [retarget suite](../../packages/core/src/motion/AutoMovieCoreMotionRetargeting.test.ts) with the effector and correction suites. Check joint admission, callback exceptions, warning order and ties against the dense reads. Run the camera suite with the prepared track and full sampler suites. Compare repeated and shuffled queries across exact keys, pre-key holds, negative times and loop seams. Check matched take inputs, durations and outcomes before attributing any change in CI time.
