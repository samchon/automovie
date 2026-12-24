---
name: development
description: Changes and validates AutoMovie code, tests, workflows and package wiring.
---

# Development

Document behavior at its owner. Record verification in the change's pull request or commit message, never as checklists or proof notes in code, tests or documentation.

The scaffold ships [Workflow](workflow.md) and [Repair](repair.md) to productions. Edit them under [scaffold prompting](../scaffold-prompting/SKILL.md).

The [design and implementation](implementation.md#design-and-implementation), [legacy forms](implementation.md#legacy-forms), [inputs](implementation.md#inputs), [TypeScript configuration](tooling.md#typescript-configuration), [tooling](tooling.md#tooling) and [license](foreign-source.md#licenses) rules apply to the whole repository. The other rules on the pages for conventions, implementation, the public SDK, comments and foreign source apply to `packages/` and every public SDK. Moved, split and renamed code meets them too: remove each construct they forbid in the same change.

| Read | For |
| --- | --- |
| [Workflow](workflow.md) | Research, develop and test a mission's whole scope |
| [Conventions](convention.md) | Name, place or declare code, or add a package dependency |
| [Implementation](implementation.md) | Write or change logic, input checks or algorithms, or replace an old form |
| [Public SDK](public-sdk.md) | Design or change a public operation, its result or its errors |
| [Comments](comments.md) | Write JSDoc, constraint tags or numeric bounds |
| [Foreign source](foreign-source.md) | Copy, port, learn from or cite an outside work |
| [Tools and configuration](tooling.md) | Choose a tool, write a script or harness, or change a tsconfig |
| [Repair](repair.md) | Change existing behavior |
| [Testing](testing/SKILL.md) | Write or run tests and checks |
