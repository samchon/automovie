# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor

## @evidence contracts/development/common.md#meaningful-documentation

States what a conveyor is with examples, which engine owner reads it, and why every band point reads one travel.

## @evidence contracts/development/design.md#principled-representation

A closed path, a band travel as a function of time and a link orientation fix every link's frame at every second.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It names no escalator, lift or track; every looped band shares it.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.ILevel

## @evidence contracts/development/common.md#meaningful-documentation

Describes links that keep the conveyor frame's axes, with examples.

## @evidence contracts/development/design.md#principled-representation

A level link needs no data beyond its tag.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only its discriminator.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.ILevel.type

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.ITangent

## @evidence contracts/development/common.md#meaningful-documentation

Describes links that turn with the path and the axes they take, with examples.

## @evidence contracts/development/design.md#principled-representation

The direction of travel and one lateral axis fix a link's frame on each segment.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It adds only the lateral axis to its tag.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.ITangent.type

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.ITangent.axis

## @evidence contracts/development/common.md#meaningful-documentation

Names the lateral axis, its frame, that it is unit and perpendicular to every segment, with an example.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.Orientation

## @evidence contracts/development/common.md#meaningful-documentation

Describes how the links turn along the path.

## @evidence contracts/development/design.md#principled-representation

A closed union on a literal `type`, one variant per orientation rule.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Each variant carries only what its rule reads.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.IProps

## @evidence contracts/development/common.md#meaningful-documentation

Describes a conveyor to prepare.

## @evidence contracts/development/design.md#principled-representation

The path, the travel and the orientation are everything the band's motion depends on.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Travel is a caller's function of time, so a constant, ramped or stopped band needs no extra field.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.IProps.path

## @evidence contracts/development/common.md#meaningful-documentation

Names the closed path's vertices, their frame, unit and order, that the last joins the first, and how a sprocket is rounded.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.IProps.travel

## @evidence contracts/development/common.md#meaningful-documentation

Names the band's travel at a second, its unit, its relation to band speed with an example, and what a negative travel does.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.IProps.orientation

## @evidence contracts/development/common.md#meaningful-documentation

Names how the links turn along the path.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.IPrepared

## @evidence contracts/development/common.md#meaningful-documentation

Describes a prepared conveyor.

## @evidence contracts/development/design.md#principled-representation

The loop length and a frame reader by station and second are all a law needs to place any number of links.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It returns a reader, not per-link records, so the link count stays the law's choice.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.IPrepared.length

## @evidence contracts/development/common.md#meaningful-documentation

Names the loop's length and its unit.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.IPrepared.frame

## @evidence contracts/development/common.md#meaningful-documentation

Names the band point's frame at a station and second, its frame of reference, that it is a pure function of time, and how to space links.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

Describes a prepared conveyor result.

## @evidence contracts/development/design.md#principled-representation

A success discriminant with its value.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only the discriminant and the prepared conveyor.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.ISuccess.value

## @evidence contracts/development/common.md#meaningful-documentation

Names the prepared conveyor.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

Describes a conveyor with no loop to run on.

## @evidence contracts/development/design.md#principled-representation

A failure discriminant with the broken condition.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only the discriminant and the reason.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.IFailure.success

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionConveyor.ts#IAutoMovieMotionConveyor.IFailure.reason

## @evidence contracts/development/common.md#meaningful-documentation

Names which condition the path breaks.
