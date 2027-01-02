# src/geometry/curve/AutoMovieGeometryIllinois.ts#AutoMovieGeometryIllinois.root

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`root` forwards `f`, bracket ends, tolerance and iteration limit to `src/internal/numeric-search/findIllinoisRoot.ts#findIllinoisRoot`, returning the Illinois-rule root or `null` when the ends do not bracket a sign change. It owns shared scalar root finding in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only a root estimate/none is requested; each iteration evaluates `f` at one new point and retains the bracket.
- Shape construction: Inapplicable; no shape is built.
- Spatial queries: Inapplicable; interval bracket search, no spatial index.
- Coupling: The stored endpoint value is coupled with the Illinois scaling (halving the kept end's value after two consecutive same-side updates), fixing plain regula-falsi stagnation; tolerances/iterations bound stopping.
- Numerical decisions: Binary64 regula-falsi arithmetic in `findIllinoisRoot.ts`, returning `null` for non-bracketing or nonfinite signs.
- Approximation: Illinois root finding is an iterative approximation within `tolerance` on `|f|`; the bracket remains an enclosure and the iteration cap returns the last estimate as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; each call stores only local endpoint state within the single search and retains no cache across calls.
- satisfied: true

# src/geometry/curve/AutoMovieGeometryIllinois.ts#AutoMovieGeometryIllinois.search

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`search` forwards a possibly-null-reading function and bracket to `src/internal/numeric-search/searchIllinoisRoot.ts#searchIllinoisRoot`, returning a structured `IAutoMovieRootSearch`. It owns checked scalar root search in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller asks for a root or a structured refusal (`bracket`, `evaluation`, `limit`); each probe reads `f` once and propagates findings.
- Shape construction: Inapplicable; no shape built.
- Spatial queries: Inapplicable; one-dimensional bracket search.
- Coupling: Bracket sign checks, evaluation null handling and Illinois updates are coupled; the search stops at the first null reading or limit and reports the remaining bracket.
- Numerical decisions: Same binary64 Illinois arithmetic as `root`; null readings become explicit `evaluation` refusals, non-brackets `bracket`, iteration exhaustion `limit`.
- Approximation: Iterative approximation bounded by `tolerance` on `|f|` and `iterations`; refusals are reported rather than silently returning an unresolved estimate.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; bracket state is local and no result cache is retained.
- satisfied: true
