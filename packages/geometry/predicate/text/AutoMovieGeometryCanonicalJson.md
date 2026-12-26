# src/text/AutoMovieGeometryCanonicalJson.ts#AutoMovieGeometryCanonicalJson.canonicalize

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The [public encoder](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/text/AutoMovieGeometryCanonicalJson.ts#L5-L23) takes one value. Scalar kind, container representation, own data properties, UTF-16 code units and active ancestors determine the text or error category. The three admitted numeric array types use the same element encoding regardless of what the numbers represent. No member name or value selects a scene, rig or action.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [v2 format](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/text/AutoMovieGeometryCanonicalJson.ts#L6-L19) sorts record keys by UTF-16 code unit and preserves array order. It encodes NaN and both infinities as the JSON token `null`. A high surrogate in `0xD800–0xDBFF` must precede a low surrogate in `0xDC00–0xDFFF`. An unpaired surrogate cannot encode a Unicode scalar. Active ancestors detect cycles while allowing repeated references on separate branches. The recursive walk has no stated nesting bound or specified result for exhaustion of the host stack. Establish that limit and its failure behavior.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public v2 case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/text/AutoMovieGeometryCanonicalJson.test.ts#L56-L134) compares handwritten text for several byte lengths, non-ASCII keys, nested values, negative zero and omitted members. Its only checked error is a Date, which has no plain record representation. Exercise nonfinite scalars, numeric streams, array holes and repeated references directly. Verify the error categories for cycles, accessors, invalid Unicode and values without a root representation.

- satisfied: false
