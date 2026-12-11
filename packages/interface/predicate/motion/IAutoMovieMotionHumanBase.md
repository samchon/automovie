# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.ISwing

## @evidence contracts/development/common.md#meaningful-documentation

The swing request combines the held bar sites and amplitude in degrees with the authored clock for the swing and its optional draw.

## @evidence contracts/development/design.md#principled-representation

The held sites bind a stationary hinge at the entered grips. The planner admits the amplitude and keeps the shape fixed while the passive profile plays. The window admits the starting mode and the grips through its end.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The single-call swing accepts both stages to keep existing callers on one command. A period-driven template uses the same separated measurement inputs and placement window.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.RiseEntry

## @evidence contracts/development/design.md#principled-representation

The seated entry is derived from the bearing seat's ground support. It joins the shared symmetric floor rise while the seat is still loaded. Low standing transitions and the two lying orientations retain their own entry points.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.ISwingWindow

## @evidence contracts/development/common.md#meaningful-documentation

The window names the passive swing's first turning point and its ending instant. An optional draw names the side of the preceding controlled movement, and a release ends the held support.

## @evidence contracts/development/design.md#principled-representation

The two instants refer to one action clock. Placement requires a positive finite duration and gives the controlled draw a positive opening interval. Without a draw the entry must already show the chosen turning angle.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The placement stage only needs clock and support-ending choices. Grip geometry, mass and period remain bound by the earlier stage.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.ISwingMeasure

## @evidence contracts/development/design.md#principled-representation

Hanging swing, climb and swim measurements use the same validation result. Duration, cycle or reach measurements live in its success payload. Refusals carry the measured parameter and its location in the error list.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.ISelfSupportContact

## @evidence contracts/development/common.md#meaningful-documentation

The goal states a rigid hand or foot point, a target bone's local point in metres, an optional outward normal in that same frame, and two instants on one clock. Equal instants specify one fitted posture.

## @evidence contracts/development/design.md#principled-representation

The whole-body fit and prepared limb use the same bone frame. A material contact publishes a zero-load witness on the performer; a pose goal contributes only the relative placement. External bearing and balance continue to use the stationary or moving surfaces named in the action.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.ISupportKey

## @evidence contracts/development/common.md#meaningful-documentation

A support key names its instant and preferred posture. It can include landmark angles or angle intervals in degrees for the fitted posture at that instant.

## @evidence contracts/development/design.md#principled-representation

Included angles ride the displayed bones and are solved together with the key's bearing and relative targets. The key's posture still supplies the preferred shape within that fit.

# src/motion/IAutoMovieMotionHumanBase.ts#IAutoMovieMotionHumanBase.ISlide

## @evidence contracts/development/common.md#meaningful-documentation

The request names the slide's body bearing, friction and window. A prepared approach names its start, with touchdown at the start of the slide.

## @evidence contracts/development/design.md#principled-representation

The selected part must first bear on the ground at the splice. The incoming displayed track gives the touchdown posture and velocity. The ground slide carries that velocity tangentially.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The caller specifies the contact and friction. Collider geometry and speed are read from the same prepared movement.
