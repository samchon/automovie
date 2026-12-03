# src/construction/IAutoMovieConstructionFill.ts#IAutoMovieConstructionFill

## @evidence contracts/development/common.md#meaningful-documentation

The declaration identifies the skin patch, the surface path that bounds its radius and the units of each datum. It describes the diagnostic when the skin has no vertex within the radius.

## @evidence contracts/development/design.md#principled-representation

Each fill has a geodesic radius in metres and one datum expressed in either world coordinates or the named surface's chart. The construction realizer validates the radius and resolves the anchor on the realized surface using its station interval and phase. It checks the resulting datum against the drawn skin before adding the fairing region.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The point form serves fills placed in the construction frame. The anchor form serves a feature whose location follows a face such as F1's mammary band. Both forms use the construction's existing skin fairing and require no extra points in the loft declarations.
