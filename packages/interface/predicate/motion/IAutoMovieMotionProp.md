# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.IArticulateProps

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the entity, its held placement and the tracks of its joints.

## @evidence contracts/development/design.md#principled-representation

Each track is one joint on one closed profile. The law admits the order and joins of a link's tracks, and the rig admits every pose they reach, interlocks and limits included.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A door's closer, a lid, a trebuchet's arm and a cannon's recoil all fit it; nothing else is asked.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.IArticulateProps.entity

## @evidence contracts/development/common.md#meaningful-documentation

The entity whose joints move.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.IArticulateProps.placement

## @evidence contracts/development/common.md#meaningful-documentation

Its world placement, held.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.IArticulateProps.tracks

## @evidence contracts/development/common.md#meaningful-documentation

The joints' tracks, a link's in film-second order.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.ITrack

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names one joint's move and its launch value.

## @evidence contracts/development/design.md#principled-representation

The profile is the engine's closed union, in the joint's unit, so a track is data, never a callback.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The launch value is what a trebuchet or a sling releases at; it is optional.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.ITrack.launch

## @evidence contracts/development/common.md#meaningful-documentation

A value whose first passing is published as `launch:<link>`, none when absent or never passed.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.ITrack.link

## @evidence contracts/development/common.md#meaningful-documentation

The one-degree-of-freedom link moved.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.ITrack.profile

## @evidence contracts/development/common.md#meaningful-documentation

How its value moves, in its unit.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names a planned movement.

## @evidence contracts/development/design.md#principled-representation

The `success` literal discriminates the result.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The entity plan is all a reader needs.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.ISuccess.plan

## @evidence contracts/development/common.md#meaningful-documentation

The plan.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

The true literal marks a planned movement.

# src/motion/IAutoMovieMotionProp.ts#IAutoMovieMotionProp.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc says why a movement cannot be planned.

## @evidence contracts/development/design.md#principled-representation

It reuses the course's failure shape.

## @evidence contracts/development/design.md#minimal-and-owned-surface

No second refusal shape is added.
