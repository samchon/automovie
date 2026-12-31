# src/templates/court/AutoMovieEnvironmentCourt.ts#AutoMovieEnvironmentCourt.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareCourt.ts`, which uses only public `Space.compose`. The relation is one closed `ring` repeat about `y` in the middle space. The author states the radius, the ordered keys, the cell and any replacement by key. The template evaluates no angle or station. `resolvePartSpace.ts` in Geometry places the members and reports a radius that is not positive and finite at `relation.radius`.

The middle space keeps its entries, placements and children, and the ring is appended after them. The outer space keeps the middle's own frame or placement. `src/internal/templates/childFields.ts` copies the cell's name, space, seed, values, bindings, scale, ride and location and leaves out a former placement, which the ring replaces.

Every bay has the path `[middle, cell, key]`. `bindPartSpace.ts` in the compiler binds the contents of a replaced key from `byKey` alone and all others from the shared cell, so the old contents of that key are not bound at all. Draws depend on this path, not on the position in the list, so a reordered key keeps them. A pose addresses one occurrence, which leaves the controls of the other bays as they were.

A missing carrier part or port of a riding cell is reported at the child's `ride`, and the middle space remains.

`Court.compose swaps one bay and retains the middle child`, `Court.compose keeps the child draw and dimensions when placing a reused child` and `Court.compose resolves the carrying part and port of each child` in `src/internal/test/editedSpaces.test.ts` cover replacement, order and faults. `src/internal/test/matrix/modifiers.test.ts` covers the radius and keys. `Court.compose poses one replaced cell apart from the controls of its siblings` in `src/internal/test/controlIsolation.test.ts` operates each bay alone.

The declared ring and the per-key binding meet the clause in source. A run of these cases, independent review and CI remain.

- satisfied: true
