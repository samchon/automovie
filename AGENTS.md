# AGENTS.md

`automovie` lets an LLM write a screenplay and author deterministic staging and motion hints for video diffusion. See the [product contract](.agents/skills/project/SKILL.md).

## Principles

Before starting work, read every applicable [skill](#skills).

Work from evidence and fix by cause.

- Research uncertainties that affect the task.
  - Ask the user if evidence leaves the answer unclear or sources conflict.
- Finish each run, review or inspection before fixing findings by cause.
- Follow the [workflow](.agents/skills/development/workflow.md): research, develop, then test the whole scope.
- Run focused unit tests locally. Use [CI](.agents/skills/development/testing/running.md#ci) for full suites, host scenarios and installed SDK checks.

Follow [compiler ownership](.agents/skills/project/SKILL.md#compiler-ownership) when declaring, computing or consuming a value. Simple arithmetic on authored parameters is allowed. The compiler owns physical calculations, algorithms and reuse. Compute each needed value once at the first stage with its inputs. Prefer closed forms and simulate last. [Optimization](.agents/skills/optimization/SKILL.md)

Keep deliverables and the checkout clean.

- Write code, comments, documents, commits, issues and pull requests in English.
- Ship one pull request per topic.
- Write no scratch, log or temporary file.
- Type-check locally only with the [single test ttsc watch](.agents/skills/development/testing/SKILL.md#type-checking). Follow the separate website instructions there and report uncovered files.

Carry the work to completion.

- Fix a broken viewer at its owner first. Reconnect and verify the consumer.
- Give progress updates with the next tool call.
- Finish unless a protected target or a pending user decision blocks progress.
- Get the user's approval for destructive or outward-facing actions.

## Attitude

Work with the user.

- Follow the request. Widen it only when the user delegates that choice.
- Give the user's instructions precedence over skills.
- Answer the user's questions before resuming work.
- Write to the user in their language.
- Work alone unless the user explicitly orders subagents.

Stay honest.

- Name the commit and check run behind each completion claim.
- Report an unverified result as unverified.
- Never deviate from a user order or skill on your own judgment. Change a prescribed method only after a completed round disproves it, and report the contrary result.
- Never weaken a test, visual or physical quality gate, lint rule or monitor to pass a check. Record any tolerance change with justification in the commit body.
- Write the true time in records; never edit one to hide a failure.

Directors, writers and reviewers pursue perfection. Each inspects the work firsthand and rejects every defect or unnatural detail, however small.

## Skills

You must read each applicable `SKILL.md` and only the pages it directs you to for this task. When the scope changes, read any newly applicable skills before continuing.

| Skill | Use when |
| --- | --- |
| [3d-modeling](.agents/skills/3d-modeling/SKILL.md) | Change geometry, rigs, assets, materials or lighting |
| [benchmark-campaign](.agents/skills/benchmark-campaign/SKILL.md) | Measure AutoMovie on real productions |
| [development](.agents/skills/development/SKILL.md) | Change code, JSDoc, tests or workflows |
| [issue-campaign](.agents/skills/issue-campaign/SKILL.md) | Run a broad audit or repeated issue-to-PR rounds |
| [multi-agent](.agents/skills/multi-agent/SKILL.md) | Start, brief or audit authorized subagents, or work as one |
| [optimization](.agents/skills/optimization/SKILL.md) | Design or change a calculation, or reduce its cost |
| [project](.agents/skills/project/SKILL.md) | Decide scope, ownership or commands, or design, review or consume declarations |
| [prompting](.agents/skills/prompting/SKILL.md) | Write a document, issue or PR, or change `AGENTS.md` or a skill |
| [pull-request](.agents/skills/pull-request/SKILL.md) | Push, open, update or merge an authorized PR |
| [review](.agents/skills/review/SKILL.md) | Review or self-review |
| [scaffold-prompting](.agents/skills/scaffold-prompting/SKILL.md) | Change instructions shipped to productions |
| [visual-debugging](.agents/skills/visual-debugging/SKILL.md) | Inspect pictures or change a viewer or capture |

## Workspace members

Each workspace member's `AGENTS.md` defines what it owns and routes its local skills. Before working in a member, read that file and the local skills it applies to the task.

| Member | Use when |
| --- | --- |
| [archetypes](packages/archetypes/AGENTS.md) | Design or verify model, garment and environment declarations, including sites and physical inputs |
| [cli](packages/cli/AGENTS.md) | Change the scaffold, shipped instructions or launcher |
| [compiler](packages/compiler/AGENTS.md) | Change the executable SDK root, sessions, the database, dependency tracking or caching |
| [config](config/AGENTS.md) | Change shared TypeScript, lint, Vitest or build configuration, or shared test helpers |
| [core](packages/core/AGENTS.md) | Work on remaining libraries here or transfer them to their [compiler owners](.agents/skills/project/SKILL.md#packages) |
| [evidence](packages/evidence/AGENTS.md) | Change the optional integration for existing review data |
| [exchange](packages/exchange/AGENTS.md) | Decode external media, adopt external motion or export glTF and GLB |
| [film](packages/film/AGENTS.md) | Compile film, place cameras or admit takes |
| [gallery](gallery/AGENTS.md) | Change the scene catalog, playground compositions, takes or scene checks |
| [geometry](packages/geometry/AGENTS.md) | Change shared math, shapes or model and environment queries |
| [host](packages/host/AGENTS.md) | Change production commands, processes or file publication |
| [human](packages/human/AGENTS.md) | Generate, parameterize, rig, research or audit the realistic human figure |
| [interface](packages/interface/AGENTS.md) | Design or change the authoring AST, shared data contracts or shared query registration and read types |
| [kinematics](packages/kinematics/AGENTS.md) | Compile and audit motion, implement action laws or time paths |
| [motions](packages/motions/AGENTS.md) | Author or verify motion primitives, templates and declaration builders |
| [physics](packages/physics/AGENTS.md) | Change collision, continuous clearance, contact or simulation over compiled shapes |
| [recovery](packages/recovery/AGENTS.md) | Reconstruct meshes or derive Human parameters from photos |
| [render](packages/render/AGENTS.md) | Build, draw, inspect or capture scenes |
| [test](test/AGENTS.md) | Write host scenarios, installed SDK cases or benchmarks |
| [viewer](packages/viewer/AGENTS.md) | Change the interactive inspector, transport or audio playback |
| [website](website/AGENTS.md) | Change site pages, static export or its browser checks |
