# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.prepareBoundaryLength

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareBoundaryLength`, `hypotBinary64`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareBoundaryLength` (src/math/optimization/AutoMovieGeometryPlanarHull.ts:60) is decided solely by the coordinate keys and ordered boundary points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareBoundaryLength`, `hypotBinary64`, `powerOfTwo`) was read in full. Method: closed polygonal perimeter sum `sum hypotBinary64(dx, dy)` over consecutive cyclic vertex pairs (scaled IEEE-754 `hypotBinary64`, returning `0` for `< 2` points). No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/optimization/AutoMovieGeometryPlanarHull.test.ts across named keys (`"x"/"y"`) and tuple keys (`0/1`), rectangles and triangles at scales `1e-3..1e3`, and empty/single-point zero results.

- satisfied: true

# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.preparePerimeter

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`preparePerimeter`, `prepareVertices`, `prepareSortedPlanarHull`, `prepareBoundaryLength`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `preparePerimeter` (src/math/optimization/AutoMovieGeometryPlanarHull.ts:43) is decided solely by the coordinate keys and point set.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`preparePerimeter`, `prepareVertices`, `prepareSortedPlanarHull`, `prepareBoundaryLength`, `hypotBinary64`) was read in full. Method: Andrew's monotone chain planar convex hull (`prepareSortedPlanarHull`) followed by closed boundary length via scaled IEEE-754 `hypotBinary64` (returning `0` for `< 2` points and twice segment length on collinear points). No tolerance or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/optimization/AutoMovieGeometryPlanarHull.test.ts across named and tuple keys, squares with interior/collinear points, triangles, segments at scales `1e-3..1e3`, and empty/single-point zero results.

- satisfied: true

# src/math/optimization/AutoMovieGeometryPlanarHull.ts#AutoMovieGeometryPlanarHull.prepareVertices

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareVertices`, `prepareSortedPlanarHull`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareVertices` (src/math/optimization/AutoMovieGeometryPlanarHull.ts:22) is decided solely by the coordinate keys and point set.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareVertices`, `prepareSortedPlanarHull`) was read in full. Method: lexicographic sort on `(x, y)` followed by Andrew's monotone chain counter-clockwise convex hull (`prepareSortedPlanarHull`), retaining original point object identities. Holds no constant above 2, no tolerance and no unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/math/optimization/AutoMovieGeometryPlanarHull.test.ts across named and tuple keys, unordered rectangles with interior and collinear points, triangles at scales `1e-3..1e3`, identity preservation, and empty/single-point cases.

- satisfied: true
