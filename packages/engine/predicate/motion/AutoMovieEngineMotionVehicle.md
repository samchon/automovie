# src/motion/AutoMovieEngineMotionVehicle.ts#AutoMovieEngineMotionVehicle.prepareAckermann

## @evidence contracts/development/implementation.md#principled-implementation

The prepared reader uses the same curvature constraint as the slip reader. The finding names the authored curvature and gives the inverse-metre bounds derived from the rear axle offset.

# src/motion/AutoMovieEngineMotionVehicle.ts#AutoMovieEngineMotionVehicle.prepareSlip

## @evidence contracts/development/implementation.md#principled-implementation

The reader collects independent turn-radius and tire-grip findings. It evaluates the slide angle once the geometry yields a longitudinal axle velocity. The angle's feasible bounds are open and a slide angle of zero uses the same Ackermann calculation.
