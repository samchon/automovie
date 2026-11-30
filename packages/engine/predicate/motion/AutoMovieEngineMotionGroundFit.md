# src/motion/AutoMovieEngineMotionGroundFit.ts#AutoMovieEngineMotionGroundFit.plane

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states the plane's form, how its slopes are solved and why centring is used, which point sets determine it uniquely, how collinear and coincident plan positions are handled and what plane each gives (a trot diagonal or a two-wheeler's patches), and the refusal for no points.

## @evidence contracts/development/implementation.md#principled-implementation

The fit is ordinary least squares of the height residuals: the plane passes through the centroid, which eliminates the intercept exactly, and the two slopes solve the centred 2 × 2 normal equations by Cramer's rule, well scaled far from the origin. A plan scatter whose relative determinant `det / (Sxx + Szz)²` falls below `1e-12` is read as a line, a threshold far above rounding and far below any real stance or track; the slope is then determined only along the scatter's principal axis, read from its larger row, and the plane is level across it, the minimum-norm least-squares answer. Coincident plan positions give a level plane at the mean height. The normal is the unit `(−b, 1, −c)`.

## @evidence contracts/development/implementation.md#efficient-algorithms

Two passes over the points accumulate the centroid and the five centred sums; the solve is a closed-form 2 × 2 system with no iteration, so a fit is linear in the number of points and allocates only its result.

# src/motion/AutoMovieEngineMotionGroundFit.ts#AutoMovieEngineMotionGroundFit.fit

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc states what is kept (plan position and heading), what is set (up onto the plane's normal, height from the support centroid), how the ground is sampled, why the forward stays at the steered heading, what the residuals mean (a strut's travel or a leg's extra reach, not hidden error), when they are zero, and the refusal for no support point.

## @evidence contracts/development/implementation.md#principled-implementation

The ground is read under each support point at the body's level placement and fitted by `plane`. The tilted rotation keeps the forward in the plane at exactly the level heading (`spatialFrame.onPlane`), so a car on a side slope still points where it was steered. The scaled local centroid carried by that rotation lands on the plane's centroid point, which fixes the translation in closed form. Residuals are the ground height under each placed support point less its height, so any second-order horizontal shift from tilting and any unevenness the plane does not follow are reported, not absorbed.

## @evidence contracts/development/implementation.md#efficient-algorithms

A fit reads the ground once per support point for the plane and once more per point for its residual, runs one closed-form plane fit and one rotation, and is linear in the number of support points.
