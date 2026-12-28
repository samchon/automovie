# Environments

`@automovie/environments` is the package for declaring places: ground, buildings, rooms, openings, passages, routes and the arrangement of things in them. Its primitives each state one spatial outcome, and its templates compose them into a place. The caller supplies every thing that stands there.

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/archetypes` | Things with joints, ports, contact sites and a pose, including doors, windows, lift cars, vehicles, furniture and plants |
| `@automovie/motions` | Actions, their timing and the instant at which a staged place changes |
| `@automovie/interface` | The authoring types and shared data contracts |
| `@automovie/compiler` and its engine packages | Layout, bounds, support, fit, wall cuts, route search, clearance, findings, reuse and drawing |

Tell a place from a thing by what a shot does with it, never by its size. The contents of a place keep separate identities among its floors, routes and openings. A thing moves as one body with joints and a pose. For a subject that is both, such as a railway carriage and its compartments, write two declarations and never one type.

| Task | Skill |
| --- | --- |
| Write a primitive or template, take things from the caller, or place and repeat contents | [Place design](.agents/skills/place-design/SKILL.md) |
| Test the promise of a primitive or template and state its verdict | [Environment contracts](.agents/skills/contracts/SKILL.md) |
| Check a declaration under changed names, sizes, counts and contents | [Verification](.agents/skills/verification/SKILL.md) |

## Two prohibitions

Both hold for every place, including one that fails a check.

1. Never perform [calculations](.agents/skills/place-design/principle.md#recognize-a-hidden-calculation) or work around engine defects in a declaration, directly or through helpers, here or in a production. Declare the dimension, relation, opening, link or required clear space.
2. Never ask the compiler, an engine package or `@automovie/interface` for a feature, type or option made for one place, such as a wall rule for one castle. Ask for the [general law](.agents/skills/place-design/principle.md#when-a-capability-is-missing) that the place lacks, and show an unlike place that needs it.

Until that law exists, keep the declaration as the place should be. The compiler builds the nearest place and names what it misses.

## Declarations

Every public function returns [declarations](.agents/skills/place-design/principle.md) only, and works for every thing the caller supplies without a changed number.

- Give general capability here. Finished and furnished places stay in productions.
- In shipped source, import only `@automovie/interface`.
- Never name `@automovie/archetypes` in a manifest, type, test or example here. The caller binds things to places through the types of `@automovie/interface`.
- When a place function still ships from `@automovie/archetypes`, move it here under these rules together with its tests and evidence statements, and delete it there in the same change.
