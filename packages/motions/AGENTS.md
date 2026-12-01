# Motions

`@automovie/motions` owns action laws and their composition for people, animals, vehicles, fixtures and props: the shipped templates, the human authoring commands and the grammar's operators. Universal motion primitives belong to `engine`, and entity data tables to `archetypes`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Laws

A template holds only data and composes public motion commands; keep mechanics and solvers in the authoring commands or `engine`. Read entity data through `interface` contracts. [Template authoring](../../.agents/skills/motion/templates.md) · [What a law holds](../../.agents/skills/motion/laws/law-design.md#what-a-law-holds)

Prefix public names with `AutoMovieMotion`. Put human commands in `src/authoring/` and non-human commands in `src/entity/` or `src/legged/`. Define a human law with `AutoMovieMotionHumanAuthoring.law` and `{ phases, base, parts }`.

Read every human value a law does not take as a parameter through `AutoMovieMotionHumanDefaults.value`, and cite each override through `override`. Vary proficiency and style through the shared skill and seeded `Variation`, and author abrupt changes with `Phases` and `Cut`. [Variation](../../.agents/skills/motion/laws/variation.md)

## Exports

Export a missing operation and its types from the package entry points before a template uses it. [Missing capabilities](../../.agents/skills/motion/primitives/ownership.md#missing-capabilities)

## Verify

Test shared mechanics and refusals at their owner, and each template through its whole-take test. [Template checks](../../.agents/skills/motion/templates.md#template-checks) · [Primitive testing](../../.agents/skills/motion/primitives/testing.md) · [Validation](../../.agents/skills/development/validation.md)
