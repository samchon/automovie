# src/everyday/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.crossAnkleOverKnee

## @evidence contracts/development/common.md#meaningful-documentation

The public crossing starts with two floor plants and a stationary seat. The seat and carrying foot keep their supports through the lift, hold and return. The released foot returns to its original plant.

`everyday-seated-sweep` retains the chair's popliteal height and front edge. Its front and side views show the real chair colliders. The case checks ankle-to-thigh contact during the hold, the raised hip's bounds and minimum separation from the chair and carrying leg through the complete cross and return.

## @evidence contracts/development/implementation.md#principled-implementation

The crossing consumes the canonical femoral chart in [the ISB hip recommendation](https://isbweb.org/standards/hip.pdf) and [OpenSim Gait2392's three hip rotations](https://github.com/opensim-org/opensim-core/blob/7e60ab548bd77562a78d1fdac1447a7bec64c17f/Bindings/Java/Matlab/examples/testData/Subject01/subject01_gait2392_scaled.osim). It uses the calibrated flexion-dependent ranges without changing limits for this action. The existing analytic hinge reads the other thigh's real upward surface. Every candidate path uses [midpoint state admission](https://ompl.kavrakilab.org/DiscreteMotionValidator_8cpp_source.html#l00093) with a bound on swept displacement. It keeps the ordinary rigid allowance at the existing floor and chair contacts. [Ganokroj et al.](https://doi.org/10.1186/s12891-021-04487-z) measured the figure-four posture on both sexes.

## @evidence contracts/development/implementation.md#efficient-algorithms

The joint chart, fixed chair bounds, collider distances and swept radii are bound during preparation. The display reads the fitted keys by time. Positive geometric separation certifies whole spans without subdividing them into display frames.
