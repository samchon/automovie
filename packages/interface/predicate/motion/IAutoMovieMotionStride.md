# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IProps

## @evidence contracts/development/common.md#meaningful-documentation

Describes one limb's steady stride to plan.

## @evidence contracts/development/design.md#principled-representation

A carrier, a mount point, a cycle and a footfall row fix every stance and plant. The lift, ground and window shape the swing and bound the plan.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses the cycle's `IPlanned` and `IFootfall`, and the ground contract.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IProps.carrier

## @evidence contracts/development/common.md#meaningful-documentation

Names the frame the limb is mounted on and its axes.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IProps.mount

## @evidence contracts/development/common.md#meaningful-documentation

Names the point the foot is planted under, its frame and unit, and that its height is ignored.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IProps.cycle

## @evidence contracts/development/common.md#meaningful-documentation

Names the planned cycle whose turns and inverse time the stances.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IProps.footfall

## @evidence contracts/development/common.md#meaningful-documentation

Names the limb's Hildebrand row, its ranges and the walk threshold.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IProps.lift

## @evidence contracts/development/common.md#meaningful-documentation

Names the swing's apex height, its unit and sign.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IProps.ground

## @evidence contracts/development/common.md#meaningful-documentation

Names the ground and its default.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IProps.from

## @evidence contracts/development/common.md#meaningful-documentation

Names the plan's first film second.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IProps.to

## @evidence contracts/development/common.md#meaningful-documentation

Names the plan's last film second and its order.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlace

## @evidence contracts/development/common.md#meaningful-documentation

Describes one limb's stances given as windows and names the function that reads them.

## @evidence contracts/development/design.md#principled-representation

A legged law decides when a foot stands, and the kernel decides where it plants and how it swings. Windows of film seconds carry that decision without restating the law's clock.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It shares every field but the timing with `IProps`; the timing is one array of `IWindow`.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlace.carrier

## @evidence contracts/development/common.md#meaningful-documentation

Names the frame the limb is mounted on and its axes.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlace.mount

## @evidence contracts/development/common.md#meaningful-documentation

Names the point the foot is planted under, its frame and unit, and that its height is ignored.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlace.stances

## @evidence contracts/development/common.md#meaningful-documentation

States the windows' order, that at least one is given, and that each starts no earlier than the last ends.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlace.lift

## @evidence contracts/development/common.md#meaningful-documentation

Names the swing's apex height, its unit and sign.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlace.ground

## @evidence contracts/development/common.md#meaningful-documentation

Names the ground and its default.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlace.from

## @evidence contracts/development/common.md#meaningful-documentation

Names the plan's first film second.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlace.to

## @evidence contracts/development/common.md#meaningful-documentation

Names the plan's last film second and its order.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IWindow

## @evidence contracts/development/common.md#meaningful-documentation

Describes a stance's window of film seconds.

## @evidence contracts/development/design.md#principled-representation

A touchdown and a lift-off are the whole timing of a stance.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two numbers; an unending stance uses `Infinity`.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IWindow.start

## @evidence contracts/development/common.md#meaningful-documentation

Names the touchdown in film seconds.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IWindow.end

## @evidence contracts/development/common.md#meaningful-documentation

Names the lift-off, its order and the infinite end of a foot that stays down.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IStance

## @evidence contracts/development/common.md#meaningful-documentation

Describes one planted window of the foot.

## @evidence contracts/development/design.md#principled-representation

A stance's index, window, plant and heading are what a swing interpolates between.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Five fields shared by `plan` and `place`.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IStance.index

## @evidence contracts/development/common.md#meaningful-documentation

Defines the index for each planner.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IStance.start

## @evidence contracts/development/common.md#meaningful-documentation

Names the touchdown in film seconds.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IStance.end

## @evidence contracts/development/common.md#meaningful-documentation

Names the lift-off and when it is infinite.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IStance.position

## @evidence contracts/development/common.md#meaningful-documentation

Defines the plant as the neutral point, its frame and unit, and the unending case.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IStance.heading

## @evidence contracts/development/common.md#meaningful-documentation

Defines the heading's axis, sign, unit and the second it is read at.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IFoot

## @evidence contracts/development/common.md#meaningful-documentation

Describes the foot at one film second.

## @evidence contracts/development/design.md#principled-representation

A position, heading, contact flag, stance and swing progress are what a limb solve and a cue read.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Five fields.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IFoot.position

## @evidence contracts/development/common.md#meaningful-documentation

Names the foot's world position and unit.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IFoot.heading

## @evidence contracts/development/common.md#meaningful-documentation

Names the heading's axis, sign and unit.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IFoot.planted

## @evidence contracts/development/common.md#meaningful-documentation

Names whether the foot is planted.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IFoot.stance

## @evidence contracts/development/common.md#meaningful-documentation

Defines which stance it refers to, planted or swinging.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IFoot.swing

## @evidence contracts/development/common.md#meaningful-documentation

Defines the swing's progress and its value while planted.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlan

## @evidence contracts/development/common.md#meaningful-documentation

Describes a planned stride.

## @evidence contracts/development/design.md#principled-representation

The stances and a pure sampler are the plan's whole state.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two fields.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlan.stances

## @evidence contracts/development/common.md#meaningful-documentation

States which stances are kept and their order.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IPlan.sample

## @evidence contracts/development/common.md#meaningful-documentation

States the clamp and the order independence of reads.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

Describes a planned stride.

## @evidence contracts/development/design.md#principled-representation

The success variant, discriminated by `success`.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The discriminant and the plan.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of success.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.ISuccess.value

## @evidence contracts/development/common.md#meaningful-documentation

Names the plan.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

Describes a stride outside the plan's domain.

## @evidence contracts/development/design.md#principled-representation

The failure variant carries the broken condition.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The discriminant and a reason.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IFailure.success

## @evidence contracts/development/common.md#meaningful-documentation

The literal discriminant of failure.

# src/motion/IAutoMovieMotionStride.ts#IAutoMovieMotionStride.IFailure.reason

## @evidence contracts/development/common.md#meaningful-documentation

Names the condition broken.
