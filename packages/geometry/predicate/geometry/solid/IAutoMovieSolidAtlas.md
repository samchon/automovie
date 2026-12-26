# src/geometry/solid/IAutoMovieSolidAtlas.ts#IAutoMovieSolidAtlas.across

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

[The body atlas](../../../src/internal/solid-body/solidBodyMergeAtlas.ts) copies each included face's cycles and builds a body-to-atlas index. The source chart, query coordinates, retained cycles and neighbour indices determine the crossing. Surface names only identify the charts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

[Atlas traversal](../../../src/internal/solid-body/solidBodyMergeAtlas.ts) first checks an inherited trim and remaps any crossing by its original index offset. Otherwise it takes the first minimum chart distance among violated boundaries. An intact owner may project directly. [Chord projection](../../../src/internal/solid-cycle/solidCycleFoot.ts) clamps the scalar projection to the segment, then reuses that fraction on the opposite edge. A retained point, an open edge and an excluded face all have no included neighbour. A failed projection or crossing returns its own errors. The squared chord length can underflow before the norm is scaled. A safe coordinate range for the projection is still missing.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[The body atlas tests](../../../src/geometry/solid/AutoMovieGeometrySolidBody.test.ts) cross a triangular boundary of sizes 0.25 and 8 into a chart with swapped parameters and a pair of planes with an inherited trim. They require a specific neighbour, coordinate, projection share and warning order, then a refused crossing and a successful repeat. Removing the neighbour or remaining on the kept side must yield null. A bare open edge and a tie between two rejected cycles still need independent crossing checks.

- satisfied: false

# src/geometry/solid/IAutoMovieSolidAtlas.ts#IAutoMovieSolidAtlas.kept

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

[The retained-region reader](../../../src/internal/solid-body/solidBodyMergeKept.ts) starts with any source chart on the captured face, then intersects the regions of its declared cycles in order. [Each side test](../../../src/internal/solid-cycle/solidCycleHeld.ts) uses the period, chart, cycle kind and surviving owner segments.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Each rejection ends the intersection and retains the findings gathered so far. Without an exact owner the [polygon reader](../../../src/internal/solid-cycle/solidCycleReadPolyline.ts) applies [Franklin's even-odd crossing rule](https://www.wrfranklin.org/Research/Short_Notes/pnpoly.html) after a separate closed-edge test. Both kept sides include the boundary. A winding start keeps stations at or above the boundary, an end those at or below. The prepared broad rejection adds 1e-9 times the larger of one chart unit and the endpoint magnitudes. Its derivation and valid chart scales remain undocumented.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

[Body creation and capture](../../../src/geometry/solid/AutoMovieGeometrySolidBody.test.ts) exercise an untrimmed chart, the closed edge of an exact triangular island at two scales and an inherited planar trim after face removal. Removing the live cycles must leave a captured atlas unchanged. [Cycle queries](../../../src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts) also compare reversed rings and translated periodic images. A failing inherited kept callback and a later cycle failure after an earlier warning still need direct atlas coverage.

- satisfied: false
