# Archetypes

Add a `model` choice to a family's producer before adding a producer. Model a new producer on [TrafficCone](src/architecture/AutoMovieArchetypeTrafficCone.ts), with the `AutoMovieArchetype` prefix.

Draw free dimensions only from the seed, so identical parameters and seeds serialize identically. Use metres, kilograms, degrees and `+Y` up, with floor-standing origins on the floor. Document each affordance's frame and grips. Refuse out-of-range overrides with `AutoMovieArchetypeRefusal`.

Add each new producer's stable ID to the website's [ArchetypeRegistry](../../website/src/archetypes/ArchetypeRegistry.ts).

View a producer with `pnpm inspect` or `pnpm capture` from this package.

[3D modeling](../../.agents/skills/3d-modeling/SKILL.md) · [Visual debugging](../../.agents/skills/visual-debugging/SKILL.md) · [Evidence](../../.agents/skills/contracts/SKILL.md) · [Validation](../../.agents/skills/development/validation.md)
