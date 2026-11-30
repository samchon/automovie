# src/motion/IAutoMovieMotionHumanBend.ts#IAutoMovieMotionHumanBend.IParams

## @evidence contracts/development/design.md#principled-representation

A bend is stated by the point the hand goes to, the hand, the lowering strategy and the hold, so the body is found from the hand's goal rather than authored joint by joint.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The target, the hand, the strategy, the hold and the optional balance shift.

# src/motion/IAutoMovieMotionHumanBend.ts#IAutoMovieMotionHumanBend.Strategy

## @evidence contracts/development/design.md#principled-representation

A closed set of the lowering postures the lifting literature compares, with `auto` choosing by the target's height.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Four literals.

# src/motion/IAutoMovieMotionHumanBend.ts#IAutoMovieMotionHumanBend.IShares

## @evidence contracts/development/design.md#principled-representation

An elbow hint in upper-arm lengths from the shoulder's rest place, so one hint scales with every body and follows the trunk's heading.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Three numbers on the body's own axes.

# src/motion/IAutoMovieMotionHumanBend.ts#IAutoMovieMotionHumanBend.Arm

## @evidence contracts/development/design.md#principled-representation

The named elbow presets as a closed set; `AutoMovieMotionHumanBend.ARM` states each one's shares.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Eight literals.

# src/motion/IAutoMovieMotionHumanBend.ts#IAutoMovieMotionHumanBend.ISolve

## @evidence contracts/development/design.md#principled-representation

A request for an elbow place names the body, the trunk posture that carries the shoulder, the arm and the wrist's goal, which together leave the elbow one circle of places; the rotation and the fallback are optional because only some goals turn the hand or tolerate no allowed place.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The body, the posture, the side, the point, the rotation and the fallback.

# src/motion/IAutoMovieMotionHumanBend.ts#IAutoMovieMotionHumanBend.IWrist

## @evidence contracts/development/design.md#principled-representation

The wrist goal a primitive asks at one second, the part of `ISolve` that changes over a span while the body, the arm and the fallback stay fixed.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The point and the optional rotation.

# src/motion/IAutoMovieMotionHumanBend.ts#IAutoMovieMotionHumanBend.ITrackProps

## @evidence contracts/development/design.md#principled-representation

An elbow track is fixed by the body, the arm, the span and a fallback, with the wrist goal a pure function of the posture and the second, so its knots can be solved once when the action is planned and read in any order.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The body, the side, the span's two seconds, the goal and the fallback.

# src/motion/IAutoMovieMotionHumanBend.ts#IAutoMovieMotionHumanBend.ITrack

## @evidence contracts/development/design.md#principled-representation

A track exposes the two readers a primitive has: the preparation that solves the knots on the posture so far, and the elbow read at a second.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two functions.
