# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit

## @evidence contracts/development/common.md#meaningful-documentation

States what a ground fit gives, which bodies share it, which engine owner reads it and the practice its plane follows.

## @evidence contracts/development/design.md#principled-representation

Support points in the body's frame, a level placement and a ground fix the fitted plane and the placed body.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It reuses the shared ground contract and names no hoof, tyre or hull.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IPlane

## @evidence contracts/development/common.md#meaningful-documentation

Describes a non-vertical plane by its equation and unit.

## @evidence contracts/development/design.md#principled-representation

A point, a unit normal and the two slopes describe the same plane in the forms its readers need.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries the plane only, no fit statistics.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IPlane.point

## @evidence contracts/development/common.md#meaningful-documentation

Names the plane's point over the support points' plan centroid.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IPlane.normal

## @evidence contracts/development/common.md#meaningful-documentation

Names the unit normal and that it points up.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IPlane.slope

## @evidence contracts/development/common.md#meaningful-documentation

Names the rise per metre along world `x` and `z`.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.ISlope

## @evidence contracts/development/common.md#meaningful-documentation

Describes a plane's rise per metre along world `x` and `z`.

## @evidence contracts/development/design.md#principled-representation

Two rises fix a non-vertical plane's tilt.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries the two rises only.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.ISlope.x

## @evidence contracts/development/common.md#meaningful-documentation

Names the rise per metre along world `x`.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.ISlope.z

## @evidence contracts/development/common.md#meaningful-documentation

Names the rise per metre along world `z`.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IProps

## @evidence contracts/development/common.md#meaningful-documentation

Describes a body to place on the ground.

## @evidence contracts/development/design.md#principled-representation

The support points, the level placement and the ground are all the placement depends on.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The ground is optional with a level default, so a flat scene states nothing extra.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IProps.contacts

## @evidence contracts/development/common.md#meaningful-documentation

Names the support points, their frame and unit, with examples.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IProps.placement

## @evidence contracts/development/common.md#meaningful-documentation

Names the level placement, what of it is kept and what the fit replaces.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IProps.ground

## @evidence contracts/development/common.md#meaningful-documentation

Names the ground and its default when absent.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IFit

## @evidence contracts/development/common.md#meaningful-documentation

Describes a body placed on the ground.

## @evidence contracts/development/design.md#principled-representation

The placement, the plane and the per-point residuals are what a law needs to pose the body and its struts or legs.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Residuals are reported rather than absorbed, so no strut or leg model is imposed here.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IFit.placement

## @evidence contracts/development/common.md#meaningful-documentation

Names the world placement, what it keeps and how its up and height are set.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IFit.plane

## @evidence contracts/development/common.md#meaningful-documentation

Names the fitted ground plane.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IFit.residuals

## @evidence contracts/development/common.md#meaningful-documentation

Names each residual's order, definition, unit and sign, and what it means for a strut or a leg.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.ISuccess

## @evidence contracts/development/common.md#meaningful-documentation

Describes a fitted plane or placed body.

## @evidence contracts/development/design.md#principled-representation

A success discriminant generic over its value, shared by the plane and the fit.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One generic result serves both operations.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.ISuccess.success

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.ISuccess.value

## @evidence contracts/development/common.md#meaningful-documentation

Names the plane or the placed body.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IFailure

## @evidence contracts/development/common.md#meaningful-documentation

Describes a fit with nothing to carry it.

## @evidence contracts/development/design.md#principled-representation

A failure discriminant with the broken condition.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only the discriminant and the reason.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IFailure.success

## @evidence contracts/development/common.md#meaningful-documentation

Names the discriminator.

# src/motion/IAutoMovieMotionGroundFit.ts#IAutoMovieMotionGroundFit.IFailure.reason

## @evidence contracts/development/common.md#meaningful-documentation

Names which condition the fit breaks.
