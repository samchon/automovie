# src/text/AutoMovieGeometryCanonicalJson.ts#AutoMovieGeometryCanonicalJson.canonicalize

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`AutoMovieGeometryCanonicalJson.canonicalize` delegates directly to `src/internal/canonical-json/canonicalize.ts#canonicalize`, producing the compact `automovie.canonical-json.v2` identity text for arrays, plain records and the admitted typed arrays. Identity text is a Geometry record responsibility for all inputs and refuses unsupported roots, cycles, accessors and lone surrogates through `AutoMovieGeometryCanonicalJsonError`; it computes no volume, mass or inertia.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the canonical text of the supplied value is produced; no geometry shape or physical property is calculated.
- Shape construction: No shape is constructed; arrays preserve index order and records sort enumerable own string keys by UTF-16 code units.
- Spatial queries: No spatial query is performed.
- Coupling: Encoding of nested values is coupled in one recursive owner so shared references outside the active ancestry encode identically.
- Numerical decisions: Numbers follow JSON spelling, with null for nonfinite values; the forwarder adds no numeric rule.
- Approximation: No approximation or fallback is introduced; irreversible inputs are refused instead of normalized.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`canonicalize` holds no module-level cache or mutable table; the forwarding entry in `src/text/AutoMovieGeometryCanonicalJson.ts` allocates nothing. Repeated calls reprocess the supplied value independently.

- satisfied: true
