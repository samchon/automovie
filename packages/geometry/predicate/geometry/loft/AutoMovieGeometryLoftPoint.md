# src/geometry/loft/AutoMovieGeometryLoftPoint.ts#AutoMovieGeometryLoftPoint.phaseSampler

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`phaseSampler`, `engineLoftSection/phase`, `engineLoftCapSource/at`, `readLoftChainFrame`, `readLoftChainCoefficients`, `readLoftChainLift`, `admitLayerStation`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`phaseSampler`, `engineLoftSection/phase`, `readLoftChainFrame`, `admitLayerStation`) was read in full. Method: prepares a station sampler returning world point and phase tangent `(point, tangent)` from native/continuation phase readers (`1e-9` mm endpoint admission, `4`-quarter values, quintic `0.5`/`30` blend) or spline/harmonic coefficients, returning structured refusal outside domain.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10` plus out-of-domain refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftPoint.ts#AutoMovieGeometryLoftPoint.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `sampler`, `lazy`, `readLoftChainFrame`, `readLoftChainCoefficients`, `evaluatePeriodicBSpline`, `admitLayerStation`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `sampler`, `lazy`, `evaluatePeriodicBSpline`) was read in full. Method: evaluates `sampler(chain, s)` at phase `t` (native source or uniform periodic cubic B-spline `1/6`/`4` weights, `1e-9` mm endpoint admission) and places the local point into the station frame, returning structured refusal outside domain.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10` plus out-of-domain refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftPoint.ts#AutoMovieGeometryLoftPoint.sampler

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sampler`, `lazy`, `readLoftChainFrame`, `readLoftChainCoefficients`, `readLoftChainLift`, `evaluatePeriodicBSpline`, `admitLayerStation`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sampler`, `lazy`, `readLoftChainFrame`, `evaluatePeriodicBSpline`) was read in full. Method: prepares the station's frame, lift and native or periodic cubic B-spline (`1/6`/`4` weights, `1e-9` mm admission) section reader once for repeated phase queries, returning structured refusal outside domain.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10` plus out-of-domain refusal.

- satisfied: true
