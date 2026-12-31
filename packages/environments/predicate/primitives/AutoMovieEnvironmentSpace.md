# src/primitives/AutoMovieEnvironmentSpace.ts#AutoMovieEnvironmentSpace.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls only `src/internal/primitives/declareSpace.ts`, which adds `type: "space"` to the caller's fields. The id, layout, placements, ways, installations, children, ports, seed, values, draw, bindings, axes, limits, sights, links, stations and location pass by one spread. Nothing is defaulted, derived or reordered.

Occurrences keep the author's names. `expandPartSpaceRepeat.ts` in Geometry lists the surviving keys of a repeated child, and `bindPartSpace.ts` in the compiler binds each member under `[child, key]`. A replacement under `byKey` supplies that key's contents alone, and the other members share the template. Paths are compared as tuples or with escaped segments, so a literal child `bay/a` and the key `a` below `bay` remain two occurrences.

Links are published under the paths of their owners. `installEnvironment.ts` associates a link with the fixture that its control names on that path and reads the pose of this one occurrence. Closing the gate of one copy makes only its link unavailable. A riding child keeps its rooms and routes under its own path, apart from the part that carries it, and `resolvePartSpace.ts` reports an unknown carrier or port at the child's `ride`.

A space inside itself is entered once, and the layout reports the cycle. An unknown way, port, anchor or control is reported at the field that names it, while the other placements resolve.

`Space.compose keeps a literal riding child distinct from a keyed bay` and `Space.compose keeps stationary anchor IDs when an unrelated child starts riding` in `src/internal/test/editedSpaces.test.ts` test the path boundaries. `reads a repeated doorway and its floor across shots without changing the other copy` in `src/internal/test/relations.test.ts` tests one copy's door. `stages changes on axes declared by the nested place` in `src/executable/cases/layoutCreate.test.ts` tests nested axes, and the catalog varies the optional fields.

The added tag preserves every authored field, and the cited readers supply the occurrence rules. Runs of these cases with the current snapshot comparison in `installEnvironment.ts`, independent review and CI are pending.

- satisfied: true
