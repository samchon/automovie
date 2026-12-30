# src/text/AutoMovieGeometryText.ts#AutoMovieGeometryText.compareCodeUnits

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns locale-independent UTF-16 code-unit lexicographical string comparison (`-1`, `0`, `1`) in `src/internal/text-order/compareCodeUnits.ts` so canonical JSON, population IDs, cue tie-breakers, and finding sorts agree across every OS locale without caller-specific rules. Earlier checks passed across ASCII, prefixes, and supplementary surrogate pairs (`U+10000` vs `U+FFFF`) in `src/text/AutoMovieGeometryText.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `compareCodeUnits.ts`; single direct JS relational comparison (`a < b ? -1 : a > b ? 1 : 0`) with zero allocations or locale collation overhead.
- Shape construction: Reviewed and inapplicable; string comparator.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and inapplicable; exact UTF-16 code-unit total order verified for reflexivity and antisymmetry in `AutoMovieGeometryText.test.ts`.
- Approximation: Reviewed and inapplicable; exact total order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free comparator directly evaluated with no spatial, loft, winding, or skin index (`AutoMovieGeometryText.test.ts`). Firsthand source audit of `AutoMovieGeometryText.ts` and `compareCodeUnits.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
