# src/motion/AutoMovieEngineMotionGroundFit.ts#AutoMovieEngineMotionGroundFit.prepareFit

## @evidence contracts/development/common.md#meaningful-documentation

The contacts are body-local metres. The reader fits a live world placement and accepts a ground height field for that read. The preparation ground supplies the default, or `y = 0` when absent. A fit preserves the heading and returns ordered signed residuals in metres. Empty contacts refuse the fit.

## @evidence contracts/development/implementation.md#principled-implementation

The fit samples ground beneath each level support point. The centred least-squares height plane determines the new up direction and passes through the sampled centroid. Subtracting the rotated local centroid keeps the world plan coordinates of that point. The residual pass uses the same height field in the original contact order. Preparing the arithmetic centroid follows Drake `a09e1934`, `geometry/proximity/bvh.cc`, `ComputeCentroid`. The prepared reader passes the live ground as a local input, so a nested or later read can use another field.

## @evidence contracts/development/implementation.md#efficient-algorithms

The owner copies the support points and prepares their local centroid once, with linear time and storage in the contact count. Each read takes linear time to sample the particular ground, fit its plane and compute residuals. Vehicle preparation binds its fixed wheel patches or hull points once and resolves the surface at each requested second.
