# Archetypes

`@automovie/archetypes` produces entities: seeded coarse geometry, affordances and motion data tables. Action laws for every entity belong to `motions` and universal motion machinery to `engine`; a producer plans no motion. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Imports

Depend at runtime only on `engine` and `interface`. Keep `render` and `three` imports in the checkout-only [subject module](src/executable/subjects.ts), outside the barrels; `package.json` excludes `src/executable` and `lib/executable` from publication.

## Producers

Add a `model` choice to a family's producer when it fits, before adding a producer. A producer is a public `AutoMovieArchetype<Name>` namespace with `create(params?, seed?)`, typed props and a closed affordance ID union. Put its `create<Name>` under `src/internal/` and export the owner through its family barrel. Model it on [TrafficCone](src/architecture/AutoMovieArchetypeTrafficCone.ts), built with `AutoMovieArchetypeBuilder` and the family's shared draws.

Draw free dimensions from the seed, so identical parameters and seeds serialize identically. Use metres, kilograms and degrees with `+Y` up, and put a floor-standing origin on the floor. Document affordance frames and grips. Refuse out-of-range overrides with `AutoMovieArchetypeRefusal`. [3D modeling](../../.agents/skills/3d-modeling/SKILL.md) · [Evidence](../../.agents/skills/contracts/SKILL.md)

Stage ride and articulation builders so only live inputs remain at sample time. Hoist immutable rest geometry and affordance lookups into preparation rather than initializing them lazily during sampling, canonicalize signed zero on rest frames, and return typed misses instead of throwing exceptions inside geometric searches. [Pose by time](../../.agents/skills/motion/laws/law-design.md#pose-by-time) · [Time](../../.agents/skills/motion/laws/time.md)

Add a new producer's stable ID to [ArchetypeRegistry](../../gallery/src/archetypes/ArchetypeRegistry.ts) and run `pnpm --filter @automovie/website generate:archetype-family-exports`.

## Verify

Run affected unit suites with `pnpm test <path>` from this package or `pnpm --filter @automovie/archetypes test <path>` from the root. View a producer with `pnpm inspect` or `pnpm capture` from this package. [Visual debugging](../../.agents/skills/visual-debugging/SKILL.md) · [Testing](../../.agents/skills/development/testing/SKILL.md)
