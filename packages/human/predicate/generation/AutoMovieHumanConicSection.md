# src/generation/AutoMovieHumanConicSection.ts#AutoMovieHumanConicSection.matchShoulders

## @evidence contracts/development/common.md#meaningful-documentation

Names the paired rational weights, the shared anchor and the share used to approach the curvature match.

## @evidence contracts/development/implementation.md#principled-implementation

Reuses the conics' actual tangent triangles and their inverse-square curvature law. It finds the common positive curvature as a geometric mean and carries that solution through the existing shoulder limits. The closing arc uses the same cyclic neighbours as the rest of the section.

## @evidence contracts/development/implementation.md#efficient-algorithms

The closed-form calculation uses just the two incident arcs of the supplied section. Its caller reuses the prepared layout and current section.
