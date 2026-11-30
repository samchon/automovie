# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary

## @evidence contracts/development/common.md#meaningful-documentation

States what a hung line is, which engine owner reads it, and the slack and taut shapes.

## @evidence contracts/development/design.md#principled-representation

Two ends and a length fix a hung line under gravity; the result is the curve as readers, so any share of the line is read on demand.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It names no rein, rope or cable kind; every flexible line shares it.

# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary.IProps

## @evidence contracts/development/common.md#meaningful-documentation

Describes a line to hang.

## @evidence contracts/development/design.md#principled-representation

The two ends and the length are the whole statics problem of a uniform inextensible line.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It carries only those three values.

# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary.IProps.from

## @evidence contracts/development/common.md#meaningful-documentation

Names one end, its frame and unit.

# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary.IProps.to

## @evidence contracts/development/common.md#meaningful-documentation

Names the other end, its frame and unit.

# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary.IProps.length

## @evidence contracts/development/common.md#meaningful-documentation

Names the line's length, its unit and that it is positive.

# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary.ICurve

## @evidence contracts/development/common.md#meaningful-documentation

Describes a hung line.

## @evidence contracts/development/design.md#principled-representation

Tautness, the catenary's parameter, the lowest point and point and tangent readers by share of length describe the line completely without a sampled polyline.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The readers take a share of length, so one curve serves every resolution a law draws at.

# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary.ICurve.taut

## @evidence contracts/development/common.md#meaningful-documentation

Names when a line is taut and that it then runs straight.

# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary.ICurve.parameter

## @evidence contracts/development/common.md#meaningful-documentation

Names the parameter's physical meaning, its unit and its values for a taut and a doubled line.

# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary.ICurve.lowest

## @evidence contracts/development/common.md#meaningful-documentation

Names the lowest point, its frame and unit, and when it is an end rather than the vertex.

# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary.ICurve.point

## @evidence contracts/development/common.md#meaningful-documentation

Names the point at a share of length, its frame and unit, the share's range and ends, and the taut case.

# src/motion/IAutoMovieMotionCatenary.ts#IAutoMovieMotionCatenary.ICurve.tangent

## @evidence contracts/development/common.md#meaningful-documentation

Names the unit tangent at a share of length, its direction and the share's range.
