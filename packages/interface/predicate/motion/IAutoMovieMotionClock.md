# src/motion/IAutoMovieMotionClock.ts#IAutoMovieMotionClock

## @evidence contracts/development/common.md#meaningful-documentation

Resolve names and sample prepared windows in seconds since action start. Unknown names fail at lookup or window preparation. `motionClock` clamps uniform progress to [0, 1]. When closing time minus opening time is below `1e-12` seconds, progress steps at the closing instant. `ratio` applies minimum jerk to that progress. `envelope` takes the nonnegative difference between the eased rise and fall.

## @evidence contracts/development/design.md#principled-representation

Callers supply finite seconds. `motionClock` defines `start` at zero and `end` at the duration. It rejects a nonpositive duration and repeated names, including either reserved name. It rejects instants before zero or more than `1e-9` seconds past `end`, then clamps the tolerated excess. The ordered `instants` and `events()` share the same times and omit the reserved endpoint names.

## @evidence contracts/development/design.md#minimal-and-owned-surface `motionMannerTime` uses `end` and ordered `instants` through `motionClockStretch` to retime spans, and uses `time` to check explicit span names. `prepareMotionClock` delegates uniform and eased progress to the supplied clock. `touchPresented.carry` uses `envelope` for its carry weight. `composeMotionHumanAction` publishes `events()` with the plan so the scheduler can place the same instants.
