# src/motion/IAutoMovieMotionHumanHandToFace.ts#IAutoMovieMotionHumanHandToFace.TaskInput

## @evidence contracts/development/common.md#meaningful-documentation

Use a named table task or a tagged row with its own site, cue and motion form.

## @evidence contracts/development/design.md#principled-representation

The explicit string vocabulary and object tag identify the row before planning. Untagged row objects have no alternate input shape.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The named shorthand and tagged form share the same task vocabulary. The tagged `row` selection carries the authored data needed by custom motions.

# src/motion/IAutoMovieMotionHumanHandToFace.ts#IAutoMovieMotionHumanHandToFace.HoldInput

## @evidence contracts/development/common.md#meaningful-documentation

A number is fixed dwell in seconds. A tagged range gives inclusive lower and upper durations for a seeded draw.

## @evidence contracts/development/design.md#principled-representation

The number or tagged variant distinguishes fixed duration from a bounded draw. Preparation admits the endpoint order, rejecting a negative duration.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The literal seconds used by occurrences and the range form use one shared duration owner. The tag carries the two bounds only for a draw.

# src/motion/IAutoMovieMotionHumanHandToFace.ts#IAutoMovieMotionHumanHandToFace.IAim

## @evidence contracts/development/common.md#meaningful-documentation

Name the held prop's facing affordance and the framing target. Preparation samples that framing target on entry.

## @evidence contracts/development/design.md#principled-representation

This aim turns the held prop about its working point at the face without moving that point.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Use the existing frame target vocabulary. The grip, face point and secondary handle remain part of the face task.

# src/motion/IAutoMovieMotionHumanHandToFace.ts#IAutoMovieMotionHumanHandToFace.IParams

## @evidence contracts/development/common.md#meaningful-documentation

The occurrence gives a task, with optional dwell, hand and prop. Entry custody chooses the holding hand and a free act defaults to the performer’s dominant hand.

## @evidence contracts/development/design.md#principled-representation

The row fixes the task geometry before placement. Preparation checks the free or holding hand, named working site and feasible reach. A second handle requires a kept grasp on the held prop.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same contract supports an implied tool or the existing held prop. Only a choreographed row or a prop-specific grasp needs parameters beyond the named task and optional timing.
