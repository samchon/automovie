# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IRopeTranslation

## @evidence contracts/development/common.md#meaningful-documentation

The world frame belongs to film second zero and keeps its orientation. Velocity is in world metres per second with zero vertical component.

## @evidence contracts/development/design.md#principled-representation

A fixed frame and horizontal velocity determine one position at every film second. `Base.ropeTranslation` checks that each input is finite and copies its values before binding the prop's motion.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The climb contract uses the ordinary prop `motion` callback and the existing named bar route. The factory owns both the callback and the measured velocity it exposes to the course, so the course never estimates it from an arbitrary callback.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IHookedTraverseContinuation

## @evidence contracts/development/common.md#meaningful-documentation

The entry names a preceding hanging support and keeps the hooked style. Travel starts from the entered leading grip and is signed in metres along the named bar's +X axis.

## @evidence contracts/development/design.md#principled-representation

The continuation extends the existing rope target, clock variation and travel representation. Literal `entry` and `style` fields require the four-contact hooked mode. The base command verifies time, direction and actual supports at placement.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The caller selects the route and the hanging entry. The previous motion and the displayed body supply the material stations and the posture without repeating either in the parameters.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.IPreparedRopeTraverse

## @evidence contracts/development/common.md#meaningful-documentation

The clock names the course's events in local seconds. The base carries the tracks, contact windows and defaults on that clock for action composition.

## @evidence contracts/development/design.md#principled-representation

The command prepares the phase clock before fitting the support base, and returns the two together. The base's window and event times refer to that course.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result uses the shared phases and prepared part contracts that `AutoMovieMotionHumanAuthoring.prepare` accepts. Fixed stations and fit parameters stay within the planner.
