# src/operations/AutoMovieFilmMorphLayoutOperations.ts#AutoMovieFilmMorphLayoutOperations.partition

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the mesh's `contact`, the vertex count, the triangle indices and the morph targets' moved vertices decide the regions; all come from the declared mesh, and no target or body name is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Targets are grouped by a disjoint set with path halving (`createDisjointSet`/`findDisjointSet`, `packages/geometry/src/internal/disjoint-set/findDisjointSet.ts:4`, used at `src/internal/morph-layout/partitionMorphs.ts:25-52`) that names no work. Repair: add `@reference` to the union-find work (Tarjan and van Leeuwen) at the geometry owner.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only `src/internal/morph-layout/morphLayout.test.ts` calls the internal function. Repair: test it through the public name, with meshes of unrelated sizes and target overlaps.

- satisfied: false

# src/operations/AutoMovieFilmMorphLayoutOperations.ts#AutoMovieFilmMorphLayoutOperations.size

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the entry count and the caller's texture limits decide the size.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Texture extents follow the WebGL 2.0 / OpenGL ES 3.0 limits cited at `DEFAULT_MORPH_LIMITS`; a count that does not fit throws `RangeError`, as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only `src/internal/morph-layout/morphLayout.test.ts` calls the internal function. Repair: test it through the public name, with unrelated counts and limits, including the refused one.

- satisfied: false

# src/operations/AutoMovieFilmMorphLayoutOperations.ts#AutoMovieFilmMorphLayoutOperations.textures

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the vertex, target and attribute counts of the declared mesh and the caller's limits decide the textures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The layout follows the WebGL 2.0 / OpenGL ES 3.0 limits and texel byte sizes cited in the internal module; a layout that does not fit throws `RangeError`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only `src/internal/morph-layout/morphLayout.test.ts` calls the internal function. Repair: test it through the public name, with unrelated mesh counts and limits.

- satisfied: false
