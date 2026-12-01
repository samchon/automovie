# Archetypes

`@automovie/archetypes` produces entities: seeded coarse geometry, affordances and motion data tables. Action laws for every entity belong to `motions` and universal motion machinery to `engine`; a producer plans no motion. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Imports

Depend at runtime only on `engine` and `interface`. Keep `render` and `three` imports in the checkout-only [subject module](src/executable/subjects.ts), outside the barrels.

## Producers

Add a `model` choice to a family's producer when it fits, before adding a producer. A producer is a public `AutoMovieArchetype<Name>` namespace with `create(params?, seed?)`, typed props and a closed affordance ID union. Put its `create<Name>` in the family's `internal/` and export the owner through the family barrel. Model it on [TrafficCone](src/architecture/AutoMovieArchetypeTrafficCone.ts), built with `AutoMovieArchetypeBuilder` and the family's shared draws.

Draw free dimensions from the seed, so identical parameters and seeds serialize identically. Use metres, kilograms and degrees with `+Y` up, and put a floor-standing origin on the floor. Document affordance frames and grips. Refuse out-of-range overrides with `AutoMovieArchetypeRefusal`. [3D modeling](../../.agents/skills/3d-modeling/SKILL.md) · [Evidence](../../.agents/skills/contracts/SKILL.md)

Divide every function that computes motion into stages, with only live inputs in the last. [Pose by time](../../.agents/skills/motion/laws/law-design.md#pose-by-time) · [Time](../../.agents/skills/motion/laws/time.md)

Add a new producer's stable ID to the website's [ArchetypeRegistry](../../website/src/archetypes/ArchetypeRegistry.ts) and run `pnpm --filter @automovie/website generate:archetype-family-exports`.

## Verify

Put cases under `test/src/features/archetypes/<family>/`, shared contracts in `core/` and catalogue options in `catalogue/`. View a producer with `pnpm inspect` or `pnpm capture` from this package. [Visual debugging](../../.agents/skills/visual-debugging/SKILL.md) · [Testing](../../.agents/skills/development/testing.md)
