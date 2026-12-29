# src/primitives/AutoMovieEnvironmentBuilding.ts#AutoMovieEnvironmentBuilding.building

## @evidence .agents/skills/contracts/clauses.md#api-composition

`building` calls only its own helper `src/internal/primitives/declareBuilding.ts`, which returns the props with `type: "building"` added. It computes no wall, slab or roof geometry, picks no default and calls no other builder. `src/primitives/AutoMovieEnvironmentBuilding.test.ts` passes levels, walls, named edges, openings and roofs through it, and `declares roofs and open storeys and keeps the house after a bad roof` shows a bad roof reported beside the kept house. `src/internal/test/catalogCoverage.test.ts` varies `floor`, `roofs` and `stairs` through it.

Missing proof: no controlled pair through this function varies `wallThickness`, `slabThickness` or `finish`, so none of the three has a shown effect in a public consumer. Cause: the catalog varies optional inputs only (`OptionalKeys`), and the Building cases hold these three fixed. Owner: Environments tests. Repair: vary each of the three through `AutoMovieEnvironmentBuilding.building` and assert that the compiled wall, slab and face change.

- satisfied: false
