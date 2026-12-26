# src/models/architecture/building/AutoMovieArchetypeWall.ts#AutoMovieArchetypeWall.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

High detail rounds the ends of a solid slab. A wall with a breach keeps its separate masonry cells in both modes so the specified blocks can break away. Omit `detail` or choose `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The slab sections span the declared wall height. The compiler lays the block courses and selects loose cells from the breach outline.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeWall.test.ts` checks the front ledge on low and full walls and shows how to sketch a separate arched lintel and two columns at two spans. The existing contract cases include `src/executable/cases/fixtureModels.test.ts` and `src/executable/cases/furnitureLiftCases.ts` and `src/executable/cases/mountedFixtureCases.ts`.

- satisfied: true
