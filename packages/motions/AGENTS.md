# Motions

`@automovie/motions` declares reusable outcomes and combines them into actions for every kind of entity. The authoring types belong to `@automovie/interface`, and all calculation to the compiler.

A simple animation is enough. First declare a path, a cycle, a constraint or a base motion with the target laid on it, and leave to a solve only what the joints, contacts and partners then require. A flight is a wing beat on a path, not a balance of forces.

| Task | Skill |
| --- | --- |
| Write or change a primitive or a template, or combine movements and partners | [Action design](.agents/skills/action-design/SKILL.md) |
| Test the promise of a motion primitive or template | [Motion contracts](.agents/skills/contracts/SKILL.md) |
| Check a declaration or a displayed performance | [Verification](.agents/skills/verification/SKILL.md) |

## Two prohibitions

Both hold for every motion, also while a case fails.

1. Never write solver logic or engine workarounds in a motion, here or in a production. No declaring function solves a pose, times a swing, corrects a path, checks a contact or chooses a value by the body it meets. Declare the goal, contact, path or dependency, and leave all computation to the compiler. Judge a doubtful expression by [what it decides](.agents/skills/action-design/principle.md#recognize-a-hidden-calculation).
2. Never push a motion-specific branch, feature, type or option down into `@automovie/kinematics`, `@automovie/compiler`, another engine package or `@automovie/interface`, such as a grip for one tool or a timing for one kick. Ask for the [general law](.agents/skills/action-design/principle.md#when-a-capability-is-missing) the motion lacks, and show another action on another kind of body that needs it.

Until that law exists, keep the declaration as it should play. The compiler plays the nearest motion and names what it misses.

## Declarations

Every public function returns only [declaration nodes and references](.agents/skills/action-design/principle.md), and works for every body without a changed number.

- Give general capability here. Finished content stays in productions.
- In shipped source, import only `@automovie/interface`.
