# src/geometry/solid/AutoMovieGeometrySolidChain.ts#AutoMovieGeometrySolidChain.framed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`framed`, `solidChainFramed`, `AutoMovieGeometryLoftJet.carries`, `AutoMovieGeometryLoftSection.regular`, `AutoMovieGeometryLoftFrame.horizontal`, `continueSeamStations`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` defines a pure dimensionless relative geometric tolerance (`5e-3`) with zero subject knowledge; no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`framed`, `solidChainFramed`, `AutoMovieGeometryLoftJet.carries`, `AutoMovieGeometryLoftSection.regular`, `AutoMovieGeometryLoftFrame.horizontal`, `continueSeamStations`) was read in full. Method: returns chains already carrying analytic 2-jets unchanged; attaches exact constant horizontal frames with `[0, 1, 0]` station derivative and zero curvature to unframed regular/curvature-carrying chains; otherwise delegates to natural C2 seam-station continuation (`continueSeamStations`), returning an explicit geometry refusal finding if boundary jets are unavailable.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidBlend.test.ts` across unrelated scales (`0.5`, `4`), verifying framing of unframed chains and identity pass-through of already-framed chains.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidChain.ts#AutoMovieGeometrySolidChain.surface

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`surface`, `solidChainSurface`, `AutoMovieGeometryLoftJet.carries`, `AutoMovieGeometryLoftCapSource.bounds`, `prepareSampler1`, `loftJetSampler`, `AutoMovieGeometryLoftPoint.sampler`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` carries only a pure dimensionless relative tolerance (`5e-3`); no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`surface`, `solidChainSurface`, `AutoMovieGeometryLoftJet.carries`, `AutoMovieGeometryLoftCapSource.bounds`, `prepareSampler1`, `loftJetSampler`, `AutoMovieGeometryLoftPoint.sampler`) was read in full. Method: validates carried analytic 2-jets and middle-station surface regularity (`|S_u x S_v| > 0`, finite), determines outward sign from explicit `orientation` or radial dot product, and binds an LRU station cache (`STATION_CACHE_LIMIT = 8`) with finite domain guards `[domain[0], domain[1]]` on `point`, `jet` and `jet1`. Missing jets, singular anchors, mismatched `chain.solid` or out-of-domain/`NaN` stations return explicit geometry refusal findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidBlend.test.ts` across unrelated scales (`0.5`, `4`) and orientations (`1`, `-1`), including `point`/`jet`/`jet1` evaluation and refusals for unframed chains, mismatched `chain.solid`, out-of-domain `u` and `NaN` `u`.

- satisfied: true
