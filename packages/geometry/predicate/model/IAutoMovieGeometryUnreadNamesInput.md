# src/model/IAutoMovieGeometryUnreadNamesInput.ts#IAutoMovieGeometryUnreadNamesInput.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[resolve](../../src/model/IAutoMovieGeometryUnreadNamesInput.ts) supplies declarations to [findUnreadNames.ts](../../src/internal/part-model/findUnreadNames.ts) while the name reader walks the active part tree. An absent dependency ends that branch. Recursive references require separate cycle handling.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: A tree of inline leaves requires zero callbacks. Repeated references to the same missing id should issue one callback and no shape or mass requests.
- Shape construction: The reader visits declarations and bindings. It never needs triangle construction or a physical form to decide whether a name is read.
- Spatial queries: The relevant graph is the declaration graph. No spatial hierarchy can decide lexical reachability.
- Coupling: A referenced root can occur under different bindings and group selections. Sharing its declaration must preserve distinct visibility and cycle state.
- Numerical decisions: Check exact spelling and reported order against explicit expansion, including a name inherited through one path and shadowed through another. No tolerance is involved.
- Approximation: No geometric approximation enters name membership. The observable control is equality of the returned names under expansion.

[AutoMovieGeometryModel.test.ts](../../src/model/AutoMovieGeometryModel.test.ts#L337) reads a single reference and cannot expose duplicate lookups in a diamond. The earlier public selection recorded four passes on an earlier working tree. No run covers this working tree.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The raw lookup table belongs to this invocation and retains null results separately from the analysis. For K edges to D distinct ids expect D calls instead of K. Geometry lacks current counts for mixed misses, recursion, replacement and undo.

- satisfied: false
