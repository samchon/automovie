# src/text/AutoMovieGeometryCanonicalJson.ts#AutoMovieGeometryCanonicalJson.canonicalize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic `automovie.canonical-json.v2` encoding in `src/internal/canonical-json/canonicalize.ts` across plain records, arrays, typed mesh arrays, and scalar values without caller-specific rules. Earlier checks passed on UTF-16 key ordering, multi-byte Unicode, typed arrays, array holes, and `non-plain-container`/`unsupported-value`/`accessor-property`/`invalid-unicode` refusals in `src/text/AutoMovieGeometryCanonicalJson.test.ts` (earlier result `2/2`, Geometry baseline 6354/6354).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `canonicalize.ts:62-68`: serializes `Float32Array`/`Uint16Array`/`Uint32Array` directly in one loop without `Array.from` or recursive `encode` dispatch, skips `undefined`/`function`/`symbol` object members, and verifies object/array descriptors without invoking getters.
- Shape construction: Reviewed and inapplicable; deterministic text serializer.
- Spatial queries: Reviewed and inapplicable; recursive value traversal.
- Coupling: Reviewed and applied via shared `compareCodeUnits`, `assertScalarString`, and cycle-tracking `active` set.
- Numerical decisions: Reviewed and applied; normalizes `-0` to `0`, non-finite floats to `null`, array holes to `null`, and throws `AutoMovieGeometryCanonicalJsonError` with exact categories for `bigint`, `undefined` root, accessors, non-plain containers, and lone surrogates (`AutoMovieGeometryCanonicalJson.test.ts`, earlier result `2/2`).
- Approximation: Reviewed and inapplicable; exact RFC 8785 / JCS canonical serialization.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; uses one call-local `active` cycle set and mutates zero caller inputs (`AutoMovieGeometryCanonicalJson.test.ts`, earlier result `2/2`). Builds no spatial, loft, winding, or skin index, and firsthand source audit confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true
