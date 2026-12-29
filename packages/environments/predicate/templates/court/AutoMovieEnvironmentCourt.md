# src/templates/court/AutoMovieEnvironmentCourt.ts#AutoMovieEnvironmentCourt.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareCourt.ts`, which uses only the public `AutoMovieEnvironmentSpace.compose`. It appends to the middle space one child repeated over `keys` with `byKey` and a closed `ring` relation of the stated `radius`, then stands that middle in a space named `id`. No ring position is computed here. `src/internal/test/matrix/modifiers.test.ts` checks the radius, key removal and reorder around a held middle, and a middle seated on a missing support reported and restored.

Missing proof: no case replaces one cell through `cells.byKey`, and no case gives the middle space children of its own to show that they survive beside the ring. Owner: Environments tests. Repair: replace one key, assert the old contents are gone and the siblings keep identity, and repeat with a middle that already has a child.

- satisfied: false
