# src/motion/AutoMovieEngineMotionClip.ts#AutoMovieEngineMotionClip.entityPlanToClip

## @evidence contracts/development/common.md#meaningful-documentation

The input binds the plan's world root placement to one staged node. The pose reader takes film seconds, while the clip's translation and rotation tracks take seconds since the shot's origin. The shot defaults to the plan's span. An unbounded plan needs a finite shot window. The rate defaults to 24 Hz. With a null rate, the active endpoints and authored instants supply the keys. The method throws when the window, sample grid or conversion to shot seconds cannot produce an ordered clip.

## @evidence contracts/development/implementation.md#principled-implementation

The explicit node address and the typed transform channels follow the same binding model as Godot's `AnimationMixer::_update_caches`. Intersecting the plan and shot bounds preserves the plan's first claim to the node without sampling outside the shot. Subtracting the shot origin puts that claim at the right playback instant. The fixed sample grid includes both endpoints, and its union with the plan's instants retains every exact event time once. Stock linear translation and quaternion interpolation carry the sampled transforms between keys and hold the final placement.

## @evidence contracts/development/implementation.md#efficient-algorithms

The bake reads the instants once, sorts the distinct film times, and evaluates one pose per key for both tracks. Temporary storage is linear in the number of keys. A rail ride supplies its station and dwell keys directly, so it skips the regular grid. Playback consumes the completed arrays through the existing object-motion sampler.
