# src/motion/AutoMovieEngineMotionTrajectoryPlanner.ts#AutoMovieEngineMotionTrajectoryPlanner.plan

## @evidence contracts/development/common.md#meaningful-documentation

The result carries either the trajectory plan or structured authored defects. A constraint that has a repair range includes the limits and units.

## @evidence contracts/development/implementation.md#principled-implementation

A single admission pass collects independent defects in rates, speeds and legs. It runs before route geometry or speed-profile construction. The solver diagnoses constraints that depend on measured leg distances or the jerk-profile window once those values exist.

# src/motion/AutoMovieEngineMotionTrajectoryPlanner.ts#AutoMovieEngineMotionTrajectoryPlanner.timed

## @evidence contracts/development/common.md#meaningful-documentation

The operation either prepares a time-indexed plan or returns structured findings at the authored sample paths.

## @evidence contracts/development/implementation.md#principled-implementation

The planner reads sample times once, retains all adjacent ordering conflicts and leaves geometry unread when the clock is invalid. A direction change across an otherwise valid hold records the departure time and world point.
