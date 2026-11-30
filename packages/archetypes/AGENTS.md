# Archetypes

`@automovie/archetypes` owns seeded coarse geometry, affordances and motion data tables. Depend at runtime only on `engine` and `interface`. Keep new motion laws in `motions` and reusable kernels in `engine`. Fix legacy laws in place while their receiving owners are missing, then move the laws whole and keep their data here. [Package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Produce models

Extend a family's existing producer with a `model` choice when it fits. Use a public `AutoMovieArchetype<Name>` namespace with `create(params?, seed?)`, typed props and a closed affordance ID union. Put `create<Name>` in the family's `internal/` and export the owner through its barrel. Follow [TrafficCone](src/architecture/AutoMovieArchetypeTrafficCone.ts) and build with `AutoMovieArchetypeBuilder` and shared family draws.

Draw free dimensions from the seed and keep identical parameters and seeds identical in serialization. Use metres, kilograms and degrees with `+Y` up and floor-standing origins on the floor. Document affordance frames and grips. Refuse out-of-range overrides with `AutoMovieArchetypeRefusal`. [Evidence](../../.agents/skills/contracts/SKILL.md).

## Register and verify

Add the producer's stable ID to [ArchetypeRegistry](../../website/src/archetypes/ArchetypeRegistry.ts) and run `pnpm --filter @automovie/website generate:archetype-family-exports` to list it on the website.

Select affected family tests under `test/src/features/archetypes/`. Use `core/` for shared contracts and `catalogue/` for catalogue options. [Validation](../../.agents/skills/development/validation.md).

Run `pnpm inspect` or `pnpm capture` from this package when viewing a producer. Keep `render` and `three` imports in the checkout-only [subject module](src/executable/subjects.ts), outside the barrels. [3D modeling](../../.agents/skills/3d-modeling/SKILL.md) · [Visual debugging](../../.agents/skills/visual-debugging/SKILL.md).
