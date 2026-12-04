# src/authoring/AutoMovieMotionHumanWarp.ts#AutoMovieMotionHumanWarp.effector

## @evidence contracts/development/common.md#meaningful-documentation

The command warps a hand surface or foot point over the supplied action window in world, root or shoulder coordinates. It starts from the body shown by the underlying tracks and carries their live input frame when present. The landing key uses the target at the named second. The limb can give way on rotation within its joint ranges to place the site. The result is a prepared limb track. Invalid window or mask inputs, an unattainable key, and a path whose refinement cannot resolve the measured error produce typed refusals.

## @evidence contracts/development/implementation.md#principled-implementation

The selected warp share moves the authored contact point in task space. Each displaced key fits the limb on its authored body for that second. If the joint ranges change the terminal rotation, the next fit moves the wrist or ankle by the measured contact residual. The landing retains the existing 1 nanometre fit threshold. Other keys reserve half the shared film refinement for interpolation. `placeHumanKeys` measures the displayed site at the quarter points and midpoint of each interval and subdivides against the shared film position bound, with the existing finest path interval. An unshifted key reads the authored joint angles into the closed-form limb channels.

## @evidence contracts/development/implementation.md#efficient-algorithms

Preparation shares each authored pose and input observation across path queries and retains a fitted key across refinement rounds. Only a displaced key performs a fit, within the existing sixteen-attempt limit. Refinement evaluates the same limb closure used in playback and adds keys where the displayed error calls for them. The temporary observations and fits belong to preparation. Only the final track and any required input are returned, so playback reads curves and closes the limb without repeating those fits.
