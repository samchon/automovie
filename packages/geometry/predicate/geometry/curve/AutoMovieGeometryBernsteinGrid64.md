# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.gridTangent

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`gridTangent`, `differentiateBernsteinGrid`, `addBernsteinVector`, `scaleBernsteinVector`, `elevateBernsteinVector`, `elevateBernsteinScalar`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `gridTangent` (src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts:45) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`gridTangent`, `differentiateBernsteinGrid`, `addBernsteinVector`, `scaleBernsteinVector`, `elevateBernsteinVector`, `elevateBernsteinScalar`) was read in full. Method: outer-axis derivative of a tensor-product Bernstein grid by forward differences `n * scale * (grid[i+1] - grid[i])` in the Bernstein basis (Farin *Curves and Surfaces for CAGD*), returning `[[[0, 0, 0]]]` for a degree-0 grid (`n === 0`). It holds no constant beyond `0` and `1`, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts, 'builds Hermite longitudinal grids, evaluates cross-paths and differentiates across scales', calls `gridTangent` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies the outer derivative scaled by `1 / length` reproduces endpoint physical derivatives `da` and `db`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.gridValue

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`gridValue`, `evaluateBernsteinGrid`, `evaluateBernsteinVector`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `gridValue` (src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts:38) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`gridValue`, `evaluateBernsteinGrid`, `evaluateBernsteinVector`) was read in full. Method: outer-axis de Casteljau evaluation of a tensor-product Bernstein grid at parameter `s` across each cross-path control index (Farin *Curves and Surfaces for CAGD*). It holds no constant beyond `0` and `1`, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts, 'builds Hermite longitudinal grids, evaluates cross-paths and differentiates across scales', calls `gridValue` through the public namespace across scales `1e-2`, `1`, `1e2` on both position and tangent grids at endpoints `0` and `1`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts#AutoMovieGeometryBernsteinGrid64.hermite

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`hermite`, `prepareBernsteinHermiteGrid`, `addBernsteinVector`, `scaleBernsteinVector`, `elevateBernsteinVector`, `elevateBernsteinScalar`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `hermite` (src/geometry/curve/AutoMovieGeometryBernsteinGrid64.ts:25) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`hermite`, `prepareBernsteinHermiteGrid`, `addBernsteinVector`, `scaleBernsteinVector`, `elevateBernsteinVector`, `elevateBernsteinScalar`) was read in full. Method: cubic Hermite-to-Bezier conversion along the longitudinal axis `[a, a + (length / 3) * da, b - (length / 3) * db, b]` after degree-elevating cross-paths to their common maximum degree (Farin *Curves and Surfaces for CAGD*). It holds no constant beyond `0` to `3`, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryBernsteinGrid64.test.ts, 'builds Hermite longitudinal grids, evaluates cross-paths and differentiates across scales', calls `hermite` through the public namespace across scales `1e-2`, `1`, `1e2` with mixed-degree cross-paths and verifies elevated endpoint values and derivatives.

- satisfied: true
