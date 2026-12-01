# src/motion/AutoMovieEngineMotionClip.ts#AutoMovieEngineMotionClip.entityPlanToClip

## @evidence contracts/development/common.md#meaningful-documentation

The input binds the plan's world root placement to one staged node. The pose reader takes film seconds, while the clip's translation and rotation tracks take seconds since the shot's origin. The shot defaults to the plan's span. An unbounded plan needs a finite shot window. The rate defaults to 24 Hz. With a null rate, the active endpoints and authored instants supply the keys. The method throws when the window, sample grid or conversion to shot seconds cannot produce an ordered clip.

An articulated bake takes the full plan and selected prop joint declarations. Their translation and rotation tracks are relative to their staged parents and share the root pair's clock. The placement and joints use unit scale. The bake refuses an unknown or repeated rig link, a repeated joint address, a non-unit joint scale or a mismatched or absent joint parent. A continuous joint needs enough samples to resolve its turn between keys.

## @evidence contracts/development/implementation.md#principled-implementation

The explicit node address and the typed transform channels follow the same binding model as Godot's `AnimationMixer::_update_caches`. Intersecting the plan and shot bounds preserves the plan's first claim to the node without sampling outside the shot. Subtracting the shot origin puts that claim at the right playback instant. The fixed sample grid includes both endpoints, and its union with the plan's instants retains every exact event time once. Stock linear translation and quaternion interpolation carry the sampled transforms between keys and hold the final placement.

The bake scopes each joint using the film resolver's placement address and verifies the declared parent against the entity rig. It evaluates the posed rig in the entity frame so the placement cancels before subtraction. For a nested joint, the parent inverse composed with the child's frame yields the local transform that playback needs. The sedan oracle admits the `frontLeftWheel` and `frontLeftSpin` tracks through the film gate and reconstructs both world frames at film seconds 1.125 and 2.75. Moving the root by 10^16 metres preserves the same local key values. The root pair is identical with either binding mode.

## @evidence contracts/development/implementation.md#efficient-algorithms

The bake reads the instants once, sorts the distinct film times, and evaluates one plan pose per key. An articulated bake resolves addresses and prepares the rig once. Each key reads that prepared rig once for all selected links. The flat values and copied track clocks grow with the product of keys and emitted tracks. A rail ride supplies its station and dwell keys directly, so it skips the regular grid and uses the root pair alone. Playback consumes the completed arrays through the existing object-motion sampler.
