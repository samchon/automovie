# src/motion/IAutoMovieMotionHumanFlight.ts#IAutoMovieMotionHumanFlight

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its unit and frame: take-off and touchdown as shares of the action's duration, the angular momentum in world kg m²/s or the turns it is solved from, and the landing's requirement on the rotation the flight hands back.

## @evidence contracts/development/design.md#principled-representation

A flight is the airborne window and its conserved angular momentum. The performance integrates the rotation from them after placement, so the record carries no rotation of its own and the result does not depend on evaluation order.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The window's two shares, the momentum and an optional touchdown requirement; the trajectory of the centre of mass is the authoring owner's closed form, not a field.

# src/motion/IAutoMovieMotionHumanFlight.ts#IAutoMovieMotionHumanFlight.ISolve

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its unit and frame: two frame targets read at the action's start, an apex in metres above `from` or a time in seconds, exactly one of the two, and the refusals each gives.

## @evidence contracts/development/design.md#principled-representation

A drag-free flight between two points has one free parameter, so it is asked by the apex or by the time and never both. The points are frame targets, so a rim, a landing mark or a world point is named the same way.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two points and one of two scalars; gravity is the engine's standard value.

# src/motion/IAutoMovieMotionHumanFlight.ts#IAutoMovieMotionHumanFlight.ISolved

## @evidence contracts/development/common.md#meaningful-documentation

The take-off velocity in world metres per second with +Y up, and the flight's seconds.

## @evidence contracts/development/design.md#principled-representation

The velocity is what `arc` takes, and the seconds are what a law sizes the airborne phase with, so the two fields carry a solve into an act without measuring again.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two fields, each read by `arc` or by the law's phases.

# src/motion/IAutoMovieMotionHumanFlight.ts#IAutoMovieMotionHumanFlight.IArc

## @evidence contracts/development/common.md#meaningful-documentation

Each field states its unit and frame: the act's phases and two instants, the flying point read at take-off, the take-off velocity in world metres per second, the momentum, gravity in metres per second squared (standard when absent, 0 for a coast) and the landing surface with its one-centimetre tolerance.

## @evidence contracts/development/design.md#principled-representation

An arc is the root riding the flying point's parabola from the take-off velocity over a window of the act. The window may end on a landing or on a hold the hands catch, so a rise, a hang and a drop compose as parts. Rotation is the performance's from the momentum, so the arc writes only the root's place.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The phases and two instants are required. The velocity, the flying point, the momentum, gravity and the landing are optional, each with a stated default behaviour: an absent velocity is solved from where the posture before the arc holds the root at its two instants, so an arc meets the base it flies between without the law measuring the base.
