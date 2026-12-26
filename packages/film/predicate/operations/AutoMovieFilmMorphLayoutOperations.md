# src/operations/AutoMovieFilmMorphLayoutOperations.ts#AutoMovieFilmMorphLayoutOperations.partition

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the mesh's `contact`, the vertex count, the triangle indices and the morph targets' moved vertices decide the regions; all come from the declared mesh, and no target or body name is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Targets are grouped by a disjoint set with path halving (`packages/geometry/src/internal/disjoint-set/findDisjointSet.ts`, citing Tarjan & van Leeuwen 1984, *Worst-Case Analysis of Set Union Algorithms*, J. ACM 31(2), pp. 245–281), called from `src/internal/morph-layout/partitionMorphs.ts:25-52`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmMorphLayoutOperations.test.ts` calls `AutoMovieFilmMorphLayoutOperations.partition` through the public root on meshes of unrelated sizes (12 and 24 vertices) with overlapping targets and contact regions.

- satisfied: true

# src/operations/AutoMovieFilmMorphLayoutOperations.ts#AutoMovieFilmMorphLayoutOperations.size

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the entry count and the caller's texture limits decide the size.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Texture extents follow the WebGL 2.0 / OpenGL ES 3.0 limits cited at `DEFAULT_MORPH_LIMITS`; a count that does not fit throws `RangeError`, as documented.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmMorphLayoutOperations.test.ts` calls `AutoMovieFilmMorphLayoutOperations.size` through the public root with unrelated counts, explicit tight limits, default WebGL 2 limits and an overflowing count asserting `RangeError`.

- satisfied: true

# src/operations/AutoMovieFilmMorphLayoutOperations.ts#AutoMovieFilmMorphLayoutOperations.textures

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the vertex, target and attribute counts of the declared mesh and the caller's limits decide the textures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The layout follows the WebGL 2.0 / OpenGL ES 3.0 limits and texel byte sizes cited in the internal module; a layout that does not fit throws `RangeError`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/operations/AutoMovieFilmMorphLayoutOperations.test.ts` calls `AutoMovieFilmMorphLayoutOperations.textures` through the public root with position-only and position-plus-normal counts, unrelated texture limits and `RangeError` refusals.

- satisfied: true
