# Archetypes package

`@automovie/archetypes` owns seeded coarse objects: their geometry, affordances and data tables, for props, furniture, architecture, vehicles, animals, weapons, gym, sport and music equipment, nature and furnished environments. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Boundaries

| Not here | Owner |
| --- | --- |
| Model, entity, affordance and data-table contracts | `interface` |
| Geometry, math, physics and machinery kernels | `engine` |
| Every motion law: a person's act, a gait, a ride, a fixture | `motions` |
| Drawing an archetype | `render`, through the subject module |

An archetype states what a thing is and the measured data its motion needs, such as a species gait table or a vehicle's dimensions. It plans no motion over time. No product package depends on archetypes, so a capability another package needs never lives here.

## Motion laws leaving this package

Non-human motion laws are moving to `motions` and their kernels to `engine` in campaign #4329, so the tree is partway there. The car, the bicycle, the motorcycle, the wheelchair and the boat have moved: each archetype gives its vehicle sheet (`vehicle`), which `AutoMovieMotionVehicle.drive` plans over the archetype's entity, a boat floating on `AutoMovieArchetypeSea.surface`. A prop's own moves, such as a siege engine's arm swing or a gun's recoil, are tracks (`IAutoMovieMotionProp.ITrack`) that `AutoMovieMotionProp.articulate` plays. These laws still live here: `rideQuadruped`, the quadruped stride plan, ride clock and hoof track, the escalator, moving walkway, swing, seesaw and roundabout rides, and the core `AutoMovieArchetypeCourse` and `AutoMovieArchetypeRide`.

Add no new motion law, course, clock or pendulum here. Fix a defect in an existing one in place until its owner in `motions` or `engine` lands; then move it whole, keeping its data tables here typed by `interface`. Only `src/executable/subjects.ts`, the checkout's capture module, imports `render` and `three`; it stays out of every barrel.

## Adding a producer

1. Search the family folders for a producer to extend with a `model` choice.
2. Declare the owner in `src/<family>/AutoMovieArchetype<Name>.ts`.
3. Implement `create<Name>` in `src/<family>/internal/create<Name>.ts`.
4. Re-export the owner from `src/<family>/index.ts`.
5. Write its Evidence document under `predicate/<family>/`.
6. Add its test under `test/src/features/archetypes/<family>/`.

A producer owner is a namespace with `create(params?, seed?)`, its closed `Affordance` id union and its parameter types, as `AutoMovieArchetypeTrafficCone` shows. Its JSDoc documents each affordance's frame and grip, because motion laws read that contact. Build the model with `AutoMovieArchetypeBuilder` and the family's shared draws.

The website lists a producer only after its stable id is added to `website/src/archetypes/ArchetypeRegistry.ts` and `pnpm --filter @automovie/website generate:archetype-family-exports` regenerates the family table.

## Invariants

- Runtime dependencies are `@automovie/engine` and `@automovie/interface` only.
- Every free dimension is drawn from the seed; never call `Math.random`.
- The same parameters and seed serialise to the same text.
- Lengths are metres, masses kilograms, angles degrees; `+Y` is up.
- A floor-standing archetype has its origin on the floor.
- Refuse an out-of-range override with `AutoMovieArchetypeRefusal`.

[3D modeling](../../.agents/skills/3d-modeling/SKILL.md) owns construction, environments and form inspection, and [visual debugging](../../.agents/skills/visual-debugging/SKILL.md) owns capture.

## Checks

Run the family's tests by substring, for example `pnpm test:esbuild --include test_archetypes_architecture`, under [validation](../../.agents/skills/development/validation.md). Core contracts are pinned by `test/src/features/archetypes/core/` and the catalogue options by `catalogue/`. To see a producer, run `pnpm inspect` or `pnpm capture` from `packages/archetypes`; both load `src/executable/subjects.ts`.
