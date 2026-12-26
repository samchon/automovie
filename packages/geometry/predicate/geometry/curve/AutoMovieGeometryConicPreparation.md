# src/geometry/curve/AutoMovieGeometryConicPreparation.ts#AutoMovieGeometryConicPreparation.curvatures

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`curvatures`, `policy`, `curvature`, `weight`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `curvatures` (src/geometry/curve/AutoMovieGeometryConicPreparation.ts:25) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`curvatures`, `policy`, `curvature`, `weight`) was read in full. Method: computes the shared guide curvature at each of the `4` cyclic quadrant guides as the lesser of the two adjacent rational conic endpoint curvatures `a / (2 w^2 b^2)` (`policy.ts`, `curvature.ts`, `weight.ts`). There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicPreparation.test.ts, 'prepares guide curvatures, generic quarters, G2 ends and station/phase AD sources across scales', calls `curvatures` through the public namespace across scales `1e-2`, `1`, `1e2` in both `NUMBER` and `AD` algebras.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicPreparation.ts#AutoMovieGeometryConicPreparation.end

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`end`, `norm`, `weight`, `refuseGeometry`, `atan2Binary64` and its `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `end` (src/geometry/curve/AutoMovieGeometryConicPreparation.ts:48) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`end`, `norm`, `weight`, `refuseGeometry`, `atan2Binary64`) was read in full. Method: convex rational cubic G2 end construction (Habib and Sakai 2001, p. 341) with relative radial separation budget `1e-7` and factor `4` bound in `end.ts:44,47`. Returns `{ success: true, value: null }` when `shared === own`, or a structured geometry refusal on nonpositive/out-of-range/`NaN` inputs or degenerate weights.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicPreparation.test.ts, 'prepares guide curvatures, generic quarters, G2 ends and station/phase AD sources across scales', calls `end` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying `null` when `shared === own`, non-null G2 patch when `shared < own`, and refusal on `NaN` shoulder.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicPreparation.ts#AutoMovieGeometryConicPreparation.geometry

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`geometry`, `build`, `end`, `curvature`, `weight`, `norm`, `refuseGeometry`, `readGeometryFailureReason`, `atan2Binary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `geometry` (src/geometry/curve/AutoMovieGeometryConicPreparation.ts:34) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`geometry`, `build`, `end`, `curvature`, `weight`, `norm`) was read in full. Method: builds `4` rational conic quarters (`build.ts`) and optional Habib–Sakai G2 end patches (`end.ts`, `1e-7` radial budget) over any algebra `IAlgebra<T>`, returning empty `quarters` with a non-null `failure` string on invalid lengths, nonpositive extents/curvatures, shoulders outside `(0, 1)`, or failed end patches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicPreparation.test.ts, 'prepares guide curvatures, generic quarters, G2 ends and station/phase AD sources across scales', calls `geometry` through the public namespace across scales `1e-2`, `1`, `1e2` in `NUMBER` and `AD` algebras, and verifies `failure` on nonpositive extents.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryConicPreparation.ts#AutoMovieGeometryConicPreparation.source

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`source`, `isStationOnly`, `sourceStationOnly`, `endStationOnly`, `policy`, `build`, `end`, `curvature`, `weight`, `norm`, `AD`, `atan2Binary64`, `cbrtBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `source` (src/geometry/curve/AutoMovieGeometryConicPreparation.ts:17) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`source`, `sourceStationOnly`, `endStationOnly`, `policy`, `build`, `AD`) was read in full. Method: 2nd-order forward-mode AD (Griewank & Walther *Evaluating Derivatives*) evaluation of `policy(AD)` + `build(AD)` for the `4` rational conic quarters and Habib–Sakai G2 ends, with a scalarized 3-lane station-only register fast path (`46` 3-lane slots = 4 extents, 4 shoulders, 8 own curvatures, 4 shared curvatures, 26 scratch slots `20..45`) when all phase partials are exact `+0`. Returns empty `quarters` with a `failure` reason on invalid inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryConicPreparation.test.ts, 'prepares guide curvatures, generic quarters, G2 ends and station/phase AD sources across scales', calls `source` through the public namespace across scales `1e-2`, `1`, `1e2` on both station-only and phase-varying AD jets and verifies `failure` on nonpositive extents.

- satisfied: true
