# Archetypes

`@automovie/archetypes` declares things: objects, machines, vehicles, animals, plants, garments and other coverings. It publishes [primitives and templates](.agents/skills/construction/composition.md) for parametric models with joints, controls, ports and contact sites. Authors can [compose a family](.agents/skills/construction/family.md) in any production without adding it to the package.

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/environments` | Places, such as ground, buildings, rooms, passages and routes, and the arrangement of things in them |
| `@automovie/motions` | Actions and their timing |
| `@automovie/human` | People |
| `@automovie/interface` | The authoring types and shared data contracts |
| `@automovie/compiler` and its engine packages | Geometry, placement, fit, mass, physics, checks and optimization |

Tell a thing from a place by what a shot does with it, never by its size. A thing moves as one body with joints and a pose. The contents of a place keep separate identities among its floors, routes and openings. For a subject that is both, such as a railway carriage and its compartments, write two declarations and never one type.

| Task | Skill |
| --- | --- |
| Write a primitive or template, compose a family, choose its visual detail or define a space for an action | [Construction](.agents/skills/construction/SKILL.md) |
| Cut a garment or other covering, combine layers or check their fit | [Garments and coverings](.agents/skills/garments/SKILL.md) |
| Check the catalog and test a reusable declaration or a composition | [Archetype contracts](.agents/skills/contracts/SKILL.md) |
| Check a declaration or the finished form | [Verification](.agents/skills/verification/SKILL.md) |

## Two prohibitions

Both hold for every declaration, including one that fails a check.

1. Never write solver logic or work around a geometry, physics or compiler defect inside an archetype declaration or preset, here or in a production. No declaring function calculates a mass, support, clearance, fit or placement, repairs a mesh or distorts an input to hide an engine bug. Declare the dimension, relation, connection or constraint, fix engine defects at their owning package, and judge a doubtful expression by the [bypass test](.agents/skills/construction/principle.md#recognize-a-bypass).
2. Never ask the compiler, an engine package or `@automovie/interface` for a feature, type or option made for one model, such as a solver for one hinge or a cut for one skirt. Ask for the [general law](.agents/skills/construction/principle.md#missing-capabilities) that the model lacks, and show another family that needs it.

Until that law exists, keep the declaration as it should be. The compiler builds the nearest form and names what it misses.

## Declarations

Every public function returns [declarations](.agents/skills/construction/principle.md) only, anywhere in its call path, and works without any one preset.

- Declare only what the picture or a use of the thing needs: the joint, fixed path or contact site, not the mechanism that drives it, and no mass, friction or stiffness that no use reads.
- Give general capability here. Finished content stays in productions. Of ornate decoration, only the geometry is in scope, such as profiles, sweeps and booleans.
- In shipped source, import only `@automovie/interface`. No product package depends on this one.
- Never name `@automovie/environments` in a manifest, type, test or example here. The caller binds things to places through the types of `@automovie/interface`.
- In this repository, add no new place function under `src/environments/`. Repair the present ones under the [environment contract](.agents/skills/contracts/environments.md) until they move to `@automovie/environments`.
- In this repository, the `capture` and `inspect` scripts skip the type check. Check a changed tool with the repository's test type check before trusting its output.
