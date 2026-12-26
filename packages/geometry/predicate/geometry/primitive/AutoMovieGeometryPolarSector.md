# src/geometry/primitive/AutoMovieGeometryPolarSector.ts#AutoMovieGeometryPolarSector.fullnessAt

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fullnessAt`, `polarSectorFullnessAt`, `readPolarSectorJet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fullnessAt`, `polarSectorFullnessAt`, `readPolarSectorJet`) was read in full. Method: algebraic inversion at `xi = 0.5` where bump `64 xi^3 (1 - xi)^3 = 1`, subtracting the baseline quintic Hermite polynomial (`h0..h5` Horner coefficients `6, 8, 10, 15, ...` of the exact degree-5 Hermite basis) from the target midpoint radius. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/primitive/AutoMovieGeometryPolarSector.test.ts confirming exact midpoint radius recovery across scales `1e-2` to `1e2`.

- satisfied: true

# src/geometry/primitive/AutoMovieGeometryPolarSector.ts#AutoMovieGeometryPolarSector.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `readPolarSectorPoint`, `cosBinary64`, `sinBinary64`, `reduceAngle`, `reduceGreatAngle`, `sineNearZero`, `cosineNearZero`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `readPolarSectorPoint`, `cosBinary64`, `sinBinary64`) was read in full. Method: exact polar-to-Cartesian position and first/second angle derivatives (`p = r e`, `p' = r' e + r e_perp`, `p'' = (r'' - r) e + 2 r' e_perp`) via V8/fdlibm `cosBinary64` and `sinBinary64`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/primitive/AutoMovieGeometryPolarSector.test.ts checking exact `(p, p', p'')` on circular jets across scales `1e-2` to `1e2`.

- satisfied: true

# src/geometry/primitive/AutoMovieGeometryPolarSector.ts#AutoMovieGeometryPolarSector.radius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`radius`, `readPolarSectorRadius`, `prepareSegment`, `readPolarSectorJet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`radius`, `readPolarSectorRadius`, `prepareSegment`, `readPolarSectorJet`) was read in full. Method: periodic `2*pi` reduction, binary search interval lookup (`prepareSegment`, citing three.js / SciPy), and exact quintic Hermite plus `64 xi^3 (1 - xi)^3` fullness bump (`readPolarSectorJet`). Throws for `< 2` guides, mismatched fullness count or non-increasing guide angles within one turn. No tolerance or unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/primitive/AutoMovieGeometryPolarSector.test.ts across C2 multi-guide sections, wrapped negative angles, scales `1e-2` to `1e2`, and invalid guide/fullness refusals.

- satisfied: true
