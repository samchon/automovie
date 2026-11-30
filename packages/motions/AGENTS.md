# Motions

## Compose and export

`@automovie/motions` owns action laws and their composition for people, animals, vehicles, fixtures and props. Compose every template from public motion commands and universal motion primitives from `@automovie/engine`. Read entity data through `@automovie/interface`. Reuse an existing composition, row or table entry when it fits. [Choosing the form](../../.agents/skills/motion/SKILL.md#choosing-the-form).

Define human laws with `AutoMovieMotionHumanAuthoring.law` and `{ phases, base, parts }`. Keep mechanics and solvers in shared owners. Use `src/authoring/` for human commands and `src/entity/` or `src/legged/` for non-human commands. [Package boundaries](../../.agents/skills/project/SKILL.md#packages).

Use named phases to decide when each part acts. Enable optional parts only where the act needs them. Keep contact and handoff events exact. [Pose by time](../../.agents/skills/motion/laws/transitions.md#pose-by-time).

Export missing operations and their types from the package entry points before use. Verify that installed SDK imports support direct use, command composition and authoring from examples.

## Author variation

Expose supported choices through typed props. Use shared skill and seeded `Variation` for proficiency and style. Author abrupt changes with `Phases` and `Cut`. Preserve fixed cues, contacts and outcomes. [Variation rules](../../.agents/skills/motion/laws/variation.md).

Read human defaults through `Defaults.value` and cite overrides through `Defaults.override`.

## Prepare and verify

Prepare once from bound inputs. Sample poses from the prepared plan in any time order. Prefer closed forms and use AutoKnots for needed refinement. Make simulation and diagnostics opt-in.

Test shared mechanics and refusals at the owner. Test a template's timing, contacts and outcomes through its public entry. [Motion verification](../../.agents/skills/motion/laws/verification.md) · [Validation](../../.agents/skills/development/validation.md).
