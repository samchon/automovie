# src/geometry/solid/AutoMovieGeometrySolidMeshAuthorities.ts#AutoMovieGeometrySolidMeshAuthorities.collect

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`collect`, `solidMeshAuthoritiesCollect`, `nearestCycle`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `collect` (src/geometry/solid/AutoMovieGeometrySolidMeshAuthorities.ts:54) is decided solely by the supplied mesh, loop records, chart map and optional period.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`collect`, `solidMeshAuthoritiesCollect`, `nearestCycle`, `refuseGeometry`) was read in full. Method: validation of authoritative loop vertex IDs, finite chart coordinates, exact integer periodic phase lifts (`Math.round((v - known) / period)`), half-period edge bounds (`period / 2`), and unit winding check (`|winding| === 1`) for periodic `start`/`end` loops; every violated premise returns an explicit geometry refusal finding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidMesh.test.ts` across unrelated scales (`0.25`, `5`), non-periodic island loops and periodic winding loops, including refusals on `NaN` vertex IDs, non-finite coordinates and `NaN` period.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshAuthorities.ts#AutoMovieGeometrySolidMeshAuthorities.consumedByCell

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`consumedByCell`, `solidMeshAuthoritiesConsumedByCell`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `consumedByCell` (src/geometry/solid/AutoMovieGeometrySolidMeshAuthorities.ts:27) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`consumedByCell`, `solidMeshAuthoritiesConsumedByCell`) was read in full. Method: exact comparisons of chart coordinates. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidMesh.test.ts` across scaled and translated chart cells for vertical sides, horizontal sides, corner contacts and non-consumed interior diagonals.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshAuthorities.ts#AutoMovieGeometrySolidMeshAuthorities.domainSegments

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`domainSegments`, `solidMeshAuthoritiesDomainSegments`, `solidMeshAuthoritiesCollect`, `mapGeometryFailureReason`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `domainSegments` (src/geometry/solid/AutoMovieGeometrySolidMeshAuthorities.ts:40) is decided solely by the supplied mesh, face domain bounds, chart map and optional period.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`domainSegments`, `solidMeshAuthoritiesDomainSegments`, `solidMeshAuthoritiesCollect`, `mapGeometryFailureReason`, `refuseGeometry`) was read in full. Method: delegates loop validation to `solidMeshAuthoritiesCollect`, then checks that every loop role and every segment lies on the declared rectangular boundary sides (or periodic `start`/`end` boundary stations), refusing interior-crossing segments with explicit geometry findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidMesh.test.ts` across scaled rectangular domains (`0.25`, `5`), including refusal when a domain authority segment crosses the domain interior.

- satisfied: true
