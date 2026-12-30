# src/geometry/solid/AutoMovieGeometrySolid.ts#AutoMovieGeometrySolid.combine

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolid.combine](../../../src/geometry/solid/AutoMovieGeometrySolid.ts), through [combineSolids.ts](../../../src/internal/shape-term/combineSolids.ts), evaluates regularized unions, intersections and differences for admitted box and cylinder arrangements, including hollowed joined cuboids. It publishes mesh, volume, components, handles and operand face ranges or a refusal retaining the operands.

[combineSolids.test.ts](../../../src/internal/shape-term/combineSolids.test.ts) covers a drilled box, nested circular sections, unequal-radius intersections and joined walls. The internal file calls both public functions. The earlier eight-file selection passed 37 cases.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

`src/internal/shape-term/combineSolids.test.ts#separates unresolved curves, tangencies, empty and nonmanifold results with the original operands` compares failure identity and findings through both public entry points. `src/internal/shape-term/combineSolids.test.ts#indexes separated occupied cells once and restores membership after edits` compares retained and fresh membership across edits.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Build one requested drawing and its volume. With no region sink, build zero membership trees. A prepare control adds one reader. Neither operation aggregates mass from density.
- Shape construction: Cancel interior faces before hollowing and share circular cut levels across adjacent faces. Check original ranges, outward shell orientation and the rims of open walls against the ordered Boolean law.
- Spatial queries: The operand sweep sorts closed bounds and keeps touching endpoints. The historical separated case tested one meeting pair for both face counts. Compare all tied pairs with an exhaustive operand walk and record primitive counts independently of tessellation.
- Coupling: Partition disconnected groups before section construction. Integrate circular terms independently except for mixed intersections. Keep the first operand of a difference distinct from every cutter.
- Numerical decisions: radialSign resolves circular comparisons on dyadic input. exactSignedVolume distinguishes outer shells. Check exact predicate counts, tangency and unsupported arrangements against independent signs and ordered refusals.
- Approximation: sampleLevels uses the shared chord bound sqrt(2) times radius times angular step squared divided by eight. Check the final mesh deviation at seams and compare volume to an analytic drilled or hollow solid.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuse section arrangements for metrics and drawing. No point index survives combine. A tighter deviation can change sampling while leaving the occupied volume invariant. Rebuild from restored operands and compare face ranges, measurements and all refusal fields.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolid.ts#AutoMovieGeometrySolid.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometrySolid.prepare](../../../src/geometry/solid/AutoMovieGeometrySolid.ts), through [prepareSolidCombination.ts](../../../src/internal/shape-term/prepareSolidCombination.ts), returns the same combined drawing and measurements together with a membership function for repeated point queries on the analytic occupied regions.

[combineSolids.test.ts](../../../src/internal/shape-term/combineSolids.test.ts) covers boundary, translated and mirrored membership. The earlier working-tree record covers internal combination. A direct public preparation and probe result remains unverified.

`src/internal/shape-term/combineSolids.test.ts#separates unresolved curves, tangencies, empty and nonmanifold results with the original operands` compares failure identity and findings through both public entry points. `src/internal/shape-term/combineSolids.test.ts#indexes separated occupied cells once and restores membership after edits` compares retained and fresh membership across edits.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: One [combineSolids](../../../src/internal/shape-term/combineSolids.ts) call supplies both the result and occupied regions. A refusal builds no membership tree. The reader requires no mass aggregation or separate mesh construction.
- Shape construction: Regions come from the same ordered sections as the mesh. Compare through-holes, inner walls and separated cylinders against the Boolean declaration.
- Spatial queries: [prepareSolidMembership](../../../src/internal/shape-term/prepareSolidMembership.ts) partitions region ordinals by widest centre spread. Inclusive left and right limits preserve boundary ties. The historical 8 and 16 region cases needed at most 6 and 7 X reads versus 17 and 33 for linear scans. Overlap can still require all regions.
- Coupling: One section decomposition serves both outputs. Each membership query can stop at the first containing region because only the Boolean is observable.
- Numerical decisions: Compare exact radial signs and slab endpoints on both sides of shared boundaries. Count uncertain predicates independently and reject a failed combination before preparing any reader.
- Approximation: Circular point tests use the analytic wall. Vary chord deviation and require the same answers for fixed points even when mesh detail changes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One index per successful preparation and zero further builds for the first or later probes. Change a cutter, retain the old reader separately, then undo and compare membership, volume and ordered findings with a new preparation.

- satisfied: false
