# src/geometry/loft/IAutoMovieViewAxis.ts#IAutoMovieViewAxis.IAxis.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

[The axis factories](../../../src/geometry/surface/AutoMovieGeometryViewAxis.ts) read an origin and two frame vectors, offset knots, a centre polyline and its bend lengths, or a spline and a transport step. A station selects a plane on the declared path. No factory looks up which rig will use that plane.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A straight origin advances along v × u. The level construction evaluates natural cubic X and Z offsets at height s. [Minimal transport](../../../src/internal/surface-frame/engineViewAxis/minimal.ts) uses [Wang, Jüttler, Zheng and Liu's double reflection](https://i.cs.hku.hk/GraphicsGroup/publications/pdf/Computation%20of%20rotation%20minimizing%20frames.pdf) with a caller-supplied positive step in mm and one residual step. Invalid step sizes throw. Jointed frames turn through a quintic with vanishing first and second endpoint derivatives. The jointed factory rejects an initial normal projection at most 1e−9 of the up-vector length. Its supported conditioning range and the integration error on short turns still need justification in the jointed builder.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[ViewAxis tests](../../../src/geometry/surface/AutoMovieGeometryViewAxis.test.ts) check +Y and +X normals, drifting horizontal origins, an orthogonal corner and a curved path at scales 0.1, 1 and 10. A parallel or nonfinite initial direction cannot define the jointed frame. Missing centres cannot define a run. Nonfinite bends and transport steps lack a valid length. [FullSource](../../../src/geometry/loft/AutoMovieGeometryLoftViewFullSource.test.ts) also checks the world points of an independently known section through a turned frame and a drifting plane.

- satisfied: true

# src/geometry/loft/IAutoMovieViewAxis.ts#IAutoMovieViewAxis.IAxis.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The optional frame jet depends on the axis geometry, physical station and choice of derivative coordinate. [Parameter conversion](../../../src/geometry/surface/AutoMovieGeometryViewAxisJet.ts) reads that map and the two derivative rows. A missing jet leaves the value reader independent.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The frame jet follows the first and second chain rules. A station map s(q) gives F′ s′ and F″ (s′)² + F′ s″. On the [transported spline](../../../src/internal/surface-frame/engineViewAxis/minimal.ts), transport differentiates u′ = −(u · t′)t for unit tangent t, then differentiates v = u × t. The requested station or pole coordinate determines the derivative units. Straight axes have constant chart directions. Unavailable parameter derivatives give null. Establish the turn and transported-frame error budgets before extending this statement to all supported step sizes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[Fixed and remapped jets](../../../src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts) check identity of an unchanged coordinate, zero rows for fixed axes, first and second scaling under a root coordinate, and an unavailable conversion. [The full reader](../../../src/geometry/loft/AutoMovieGeometryLoftViewFullSource.test.ts) checks all six rows of a section jet with unrelated axes and scales. Removing the axis jet preserves positions and produces an axis finding for derivatives. The [jointed and minimal checks](../../../src/geometry/surface/AutoMovieGeometryViewAxis.test.ts) currently assert availability only. Compare their actual rows against independent derivatives on and between turns and knots.

- satisfied: false
