# Compiler

`@automovie/compiler` exposes the executable SDK. Keep the authoring AST and shared data contracts in `@automovie/interface`. Follow [compiler ownership](../../.agents/skills/project/SKILL.md#compiler-ownership) and the [development workflow](../../.agents/skills/development/workflow.md).

The root provides the database entry point and may import only interface and geometry. Keep each family independently loadable through its own public entry.

| Entry | Implementation |
| --- | --- |
| `/model`, `/environment` | Geometry |
| `/human` | Human |
| `/motion` | Kinematics |
| `/film` | Film |

Import implementations from their public package roots. Keep registration local to the requested family. Importing the root or compiling a model or motion must never load film. No implementation package imports this facade.

Check each public entry in the [shared type check](../../.agents/skills/development/testing/SKILL.md#type-checking). Run focused tests with `pnpm --filter @automovie/compiler test <path>` and verify the installed entries in CI.
