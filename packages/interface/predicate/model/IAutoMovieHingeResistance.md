# src/model/IAutoMovieHingeResistance.ts#IAutoMovieHingeResistance

## @evidence contracts/development/common.md#meaningful-documentation

Inertia and dry friction are stated about the same hinge axis. The friction torque also gives the threshold to start the hinge from rest.

## @evidence contracts/development/design.md#principled-representation

The moving assembly has positive inertia in kg m² and nonnegative friction torque in N m. Hinge operation checks their ranges when it prepares a loaded stroke.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The model owns the two mechanical properties. The hand's force limit, handle and swing belong to the operation that consumes them.
