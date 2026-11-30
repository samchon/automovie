# src/motion/IAutoMovieMotionToClip.ts#IAutoMovieMotionToClip.IEntityProps

## @evidence contracts/development/common.md#meaningful-documentation

The props identify a non-looping clip and the staged root node it drives. The plan and optional shot window use film seconds. The first clip key is relative to the shot start and begins no earlier than the plan. The default sample rate is 24 Hz, and a null rate uses the active boundaries and the plan's named instants.

## @evidence contracts/development/design.md#principled-representation

The input borrows the timing, instants and pose reader from `IAutoMovieMotionEntityPlan`. A finite shot window can bound a plan that holds indefinitely. The engine bake checks that the window is positive, the plan overlaps it, the rate can produce a bounded grid and distinct key times remain ordered when moved onto the shot clock.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The clip bridge owns the node binding and its output clock. The entity plan owns motion, events and pose sampling. The plan input uses its existing timing and pose fields, which are also enough for a rigid track schedule. A rail ride selects exact keys to retain each station and dwell in the standard object-motion clip.
