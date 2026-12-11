# src/architecture/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.hingeResistance

## @evidence contracts/development/common.md#meaningful-documentation

Read a hinged door at rest. The result gives the leaf assembly's inertia in kg m² and the effective friction torque in N m about the native hinge. A sliding door has no hinge to read.

## @evidence contracts/development/implementation.md#principled-implementation

The hinge's parts and the latch hardware carry the part masses allocated by the door builder. The mass owner aggregates those parts and shifts the inertia to the hinge axis using the parallel-axis theorem. The reference opening force comes from the producer's force band, derived from the continuous opening limit in ADA 404.2.9. Its product with the pull's perpendicular arm models the opening resistance as a constant dry torque.

## @evidence contracts/development/implementation.md#efficient-algorithms

Only a consumer requesting hinge resistance reads the moving assembly. The read bounds its work by the door's affordances and part count, uses the existing allocated masses and computes the two load scalars before motion preparation.
