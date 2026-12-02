# src/production/IAutoMovieGeometryActorReader.ts#IAutoMovieGeometryActorReader

## @evidence contracts/development/common.md#meaningful-documentation

The reader documents shot-local seconds, the signed start offset, world-metre placement, borrowed output records and the missing or ambiguous references that refuse a query.

## @evidence contracts/development/design.md#principled-representation

Selector preparation binds a literal point, landmark, actor or bone to a world-point reader. An observed actor pose keeps node placement, root placement and root-free pose distinct so forward kinematics can apply each transform once in its own frame.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Distance measurement prepares two ordered selectors and shares their object channels when they belong to one compiled shot. Camera and effect measurements share a shot's object channels over a list of actors. Reach and formation queries use the full staged placement, and pose queries use the scalar summary.
