# Motions

`@automovie/motions` owns action laws and their composition for people, animals, vehicles, fixtures and props. Universal motion primitives belong to `engine`, and entity data tables to `archetypes`. [Package boundaries](../../.agents/skills/project/SKILL.md#packages)

## Layers

Templates live in domain folders, such as `sport/`, `handling/` and `everyday/`. The human primitive layer is `authoring/`, which holds the public commands, and folders such as `compose/`, `posture/`, `perform/`, `chain/`, `body/`, `law/` and `audit/`. `legged/` and `entity/` own the non-human commands. [Primitives](../../.agents/skills/motion/primitives/SKILL.md)

Prefix public names with `AutoMovieMotion`.

## Templates

A template only combines public primitives, such as the `authoring/`, `legged/` and `entity/` commands, the grammar's operators and `engine` kernels. It implements no logic or algorithm of its own. [Template authoring](../../.agents/skills/motion/templates.md) · [What a law holds](../../.agents/skills/motion/laws/law-design.md#what-a-law-holds)

Define a human template that returns `AutoMovieMotionHumanAuthoring.prepare(context, { phases, base, parts })`. Read entity data through `interface` contracts.

Read every human value a template does not take as a parameter through `AutoMovieMotionHumanDefaults.value`, and cite each override through `override`. Vary proficiency and style through the shared skill and seeded `AutoMovieMotionHumanVariation`. Author abrupt changes with `AutoMovieMotionHumanPhases` and `AutoMovieMotionHumanCut`. [Variation](../../.agents/skills/motion/laws/variation.md)

When the primitives lack a capability a template needs, stop that template and report the gap. Never write the missing logic in the template. [Missing primitives](../../.agents/skills/motion/templates.md#missing-primitives)

## Primitives

Divide every function that computes motion into stages, with only live inputs in the last. [Pose by time](../../.agents/skills/motion/laws/law-design.md#pose-by-time) · [Time](../../.agents/skills/motion/laws/time.md)

Land a missing capability at its primitive owner, as a public SDK operation, before a template uses it. [Missing capabilities](../../.agents/skills/motion/primitives/ownership.md#missing-capabilities) · [Public SDK](../../.agents/skills/development/convention.md#public-sdk)

## Verify

Unit-test shared mechanics and refusals at their primitive owner. Unit-test each template's plan through the public entries alone, and assert no solver property. Own every test in your scope, legacy tests included. [Template checks](../../.agents/skills/motion/templates.md#template-checks) · [Legacy tests](../../.agents/skills/motion/primitives/testing.md#legacy-tests) · [Testing](../../.agents/skills/development/testing.md)
