# src/geometry/loft/AutoMovieGeometryLoftParameter.ts#AutoMovieGeometryLoftParameter.centroid

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`centroid`, `planarCentroid`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `centroid` (src/geometry/loft/AutoMovieGeometryLoftParameter.ts:67) is decided solely by the polygon's 2D coordinates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`centroid`, `planarCentroid`, `hypotBinary64`) was read in full. Method: Green's-theorem shoelace signed area and first-moment polygon centroid (`planarCentroid`, falling back to vertex mean when signed area is zero and `[NaN, NaN]` when empty; scaled IEEE-754 `hypotBinary64` constants). No iteration limit is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftParameter.test.ts across rectangles, triangles, zero-area collinear polygons (vertex-mean fallback) at scales `1e-3`, `1` and `1e3`, and the empty polygon returning `[NaN, NaN]`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftParameter.ts#AutoMovieGeometryLoftParameter.phases

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`phases`, `centroid`, `planarCentroid`, `polarPhases`, `anchoredPhases`, `atan2Binary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `phases` (src/geometry/loft/AutoMovieGeometryLoftParameter.ts:54) is decided solely by the correspondence rule (`polar`, `halves`, `arclength`), polygon vertices and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`phases`, `centroid`, `planarCentroid`, `polarPhases`, `anchoredPhases`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: Green's-theorem area-centroid reference (`planarCentroid`) paired with either unwrapped polar angle (`polarPhases`, Sun `fdlibm` `atan2Binary64`) or piecewise arclength parameterization anchored at the extreme `+X` (and `-X` for `halves`) crossing of `z = centroid.z` (`anchoredPhases`, scaled `hypotBinary64`, denominator floor `1e-12` mm for degenerate half-perimeter; refuses polygons with fewer than two axis-plane crossings). No unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftParameter.test.ts across all three rules (`polar`, `halves`, `arclength`), scales `1e-3..1e3`, cyclic starts, seam signs, non-star L-shaped polygons, non-mutation, and refusal on single-point/empty polygons lacking two axis crossings.

- satisfied: true
