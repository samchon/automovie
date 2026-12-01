# src/motion/IAutoMovieMotionToClip.ts#IAutoMovieMotionToClip.IEntityProps

## @evidence contracts/development/common.md#meaningful-documentation

The props identify a non-looping clip and the staged root node it drives. The plan and optional shot window use film seconds. The first clip key is relative to the shot start and begins no earlier than the plan. The default sample rate is 24 Hz, and a null rate uses the active boundaries and the plan's named instants.

## @evidence contracts/development/design.md#principled-representation

The input borrows the timing, instants and pose reader from `IAutoMovieMotionEntityPlan`. A finite shot window can bound a plan that holds indefinitely. The engine bake checks that the window is positive, the plan overlaps it, the rate can produce a bounded grid and distinct key times remain ordered when moved onto the shot clock.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The clip bridge owns the node binding and its output clock. The entity plan owns motion, events and pose sampling. The plan input uses its existing timing and pose fields, which are also enough for a rigid track schedule. A rail ride selects exact keys to retain each station and dwell in the standard object-motion clip.

# src/motion/IAutoMovieMotionToClip.ts#IAutoMovieMotionToClip.IEntityArticulatedProps

## @evidence contracts/development/common.md#meaningful-documentation

The articulated props retain the shot window, sampling rate and root placement address. They add the full entity plan and the selected prop joints whose parent-local position and rotation share that clock. The sedan case binds a steering knuckle and its spinning tire and checks the resolved world frames at film seconds 1.125 and 2.75.

## @evidence contracts/development/design.md#principled-representation

The required plan carries the rig used to pose its links. Each binding keeps its rig link and its declared prop joint together. The bake checks known and unique links, unique joint ids, unit joint scale and matching parents before producing channels. The ordinary film gate resolves the resulting scoped addresses in the actual shot.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The same plan supplies root motion and joint values. Bindings select the subtree the author intends to animate, and the sedan emits only the knuckle and tire track pairs beside its original root pair. Scene admission, channel application and the authored node layout stay with their existing film owners.

# src/motion/IAutoMovieMotionToClip.ts#IAutoMovieMotionToClip.IEntityLinkBinding

## @evidence contracts/development/common.md#meaningful-documentation

A binding pairs a rig link id with its unit-scale prop joint declaration. A null joint parent attaches to the root placement. A nested joint names its declared parent in the same articulation.

## @evidence contracts/development/design.md#principled-representation

The prop node supplies its id, parent and parent-relative rest transform through the existing scene node contract. The bake validates the bound parent against the rig and derives the scoped channel address using the film resolver's naming law. The sedan's tire names the knuckle as its parent, so playback inherits steering once and applies spin in that frame.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The binding keeps the actual authored node with its rig link. The engine reads its existing address and hierarchy. The node can still carry the generated tire mesh through the same prop declaration that film admission and rendering consume.
