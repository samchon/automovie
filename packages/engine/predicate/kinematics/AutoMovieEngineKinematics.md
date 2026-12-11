# src/kinematics/AutoMovieEngineKinematics.ts#AutoMovieEngineKinematics.resolveAutoMovieHumanoidRingModules

## @evidence contracts/development/common.md#meaningful-documentation

The contract states the required rest joints, Human axes and units, section shapes, rigid pivot ownership and rejected structural inputs.

## @evidence contracts/development/implementation.md#principled-implementation

Both sides of each admitted elbow, wrist and knee use the smaller radius of their adjoining segments. Each bevel has equal axial distance and section radius, so its vertices lie on the sphere around the existing pivot. The trapezius section lies on the broad side of the shoulder-to-neck chord.

## @evidence contracts/development/implementation.md#efficient-algorithms

The resolver builds the rest modules without posing or resampling a joint. The extra sections emit one octagon at the chest and one on each specified hinge end. The drawing consumer reuses the resolved sections when applying rigid bone placements.
