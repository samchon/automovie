# src/motion/IAutoMovieMotionHumanStageProp.ts#IAutoMovieMotionHumanStageProp.ICue

## @evidence contracts/development/common.md#meaningful-documentation

The contract names the held digital prop, its gripping hand, the prop's pose in the performer's root frame and the three durations in seconds.

## @evidence contracts/development/design.md#principled-representation

The prop's full rigid pose is authored in the performer's frame, so the cue reads the same data when the performer moves. The template admits positive durations and delegates grip and reach admission to custody.

## @evidence contracts/development/design.md#minimal-and-owned-surface

These inputs specify one display pose and its clock. The held entry supplies both endpoints. Prop articulation, the supporting base and other actors belong to their own actions.
