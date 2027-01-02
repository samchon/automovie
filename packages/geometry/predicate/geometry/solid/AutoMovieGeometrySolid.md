# src/geometry/solid/AutoMovieGeometrySolid.ts#AutoMovieGeometrySolid.combine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`combine` forwards a solid combination input to `src/internal/shape-term/combineSolids.ts#combineSolids`, returning regularized solid operations with original operands on refusal. It owns shared solid combination in Geometry and calculates no volume, mass or inertia properties.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the combined closed-solid operation result; the operands' occupied material is drawn/measured as requested by the combination, not extra mass properties.
- Shape construction: Regularized boolean operations combine closed operand solids (walls hollow cuboids after internal-face cancellation); original operands are returned on refusal without partial result.
- Spatial queries: Inapplicable at this facade; internal shape-term operations evaluate membership/bounds as needed for construction.
- Coupling: Operand shapes, regularization and refusal semantics are coupled so internal faces cancel coherently; no unrequested density/material properties computed.
- Numerical decisions: Binary64 shape-term arithmetic per `combineSolids.ts`; refusals preserve original operands.
- Approximation: No approximation introduced by the facade; construction follows the regularized solid algebra of the underlying shape terms.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; returned combination/answer is new and no global cache is retained; callers wanting reuse use `prepare` explicitly.
- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolid.ts#AutoMovieGeometrySolid.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`prepare` forwards the solid combination input to `src/internal/shape-term/prepareSolidCombination.ts#prepareSolidCombination`, returning a prepared occupation reader for repeated membership queries in the model frame. It owns shared solid-reader preparation in Geometry and computes no volume, mass or inertia properties.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one reusable reader for occupied sections/membership; the combination is decomposed/prepared once.
- Shape construction: Solid sections/analytic terms are retained from the declared operands and boolean tree for membership queries; original operands on refusal.
- Spatial queries: The prepared reader reuses retained analytic occupied sections across membership queries instead of rebuilding shapes per point.
- Coupling: Boolean tree, operand solids and regularization are coupled into the retained section structure.
- Numerical decisions: Binary64 shape-term evaluation in `prepareSolidCombination.ts`; invalid inputs refuse with original operands.
- Approximation: No approximation beyond the declared analytic solid representation; refusal is explicit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
The returned reader retains the prepared analytic occupied sections for repeated membership queries; no global/hidden cache exists and invalidation is by preparing a replacement.
- satisfied: true
