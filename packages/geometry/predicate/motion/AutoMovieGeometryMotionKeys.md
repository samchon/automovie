# src/motion/AutoMovieGeometryMotionKeys.ts#AutoMovieGeometryMotionKeys.describe

[Public definition](../../src/motion/AutoMovieGeometryMotionKeys.ts). Earlier runs below describe prior revisions. Current execution, independent numerical comparisons where applicable and reuse measurements remain unverified. The chooser's own text comes from [chooseMotionKeys](../../src/internal/motion-keys/chooseMotionKeys.ts). Compare it by exact string equality in the executing build.

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns returning the deterministic source text of `chooseMotionKeys` in [AutoMovieGeometryMotionKeys.ts](../../src/motion/AutoMovieGeometryMotionKeys.ts) so callers storing adaptive key-selection results can key their persisted records by the chooser implementation without caller-specific rules. Earlier checks verified stability, non-emptiness, and `chooseMotionKeys` identity in [AutoMovieGeometryMotionKeys.test.ts](../../src/motion/AutoMovieGeometryMotionKeys.test.ts).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `AutoMovieGeometryMotionKeys.ts:14-16`; returns `chooseMotionKeys.toString()` directly without parsing, formatting, or hashing overhead.
- Shape construction: Reviewed and inapplicable; source-text descriptor.
- Spatial queries: Reviewed and inapplicable; no spatial query.
- Coupling: Reviewed and applied directly to `chooseMotionKeys`.
- Numerical decisions: Reviewed and inapplicable; deterministic string serialization of function source.
- Approximation: Reviewed and inapplicable; exact function source text.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests (`AutoMovieGeometryMotionKeys.test.ts`). Direct `toString()` evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `AutoMovieGeometryMotionKeys.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: false
