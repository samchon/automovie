# AGENTS.md

`automovie` lets an LLM write a screenplay and author deterministic staging and motion hints for video diffusion. See the [product contract](.agents/skills/project/SKILL.md).

## Principles

Work from evidence and fix by cause.

- Research uncertainties that affect the task.
  - When evidence leaves the answer unclear or sources conflict, decide by the field's standard practice. Ask the user only about a conflict with a user order.
- Follow the [workflow](.agents/skills/development/workflow.md). Finish each [round](.agents/skills/development/workflow.md#rounds) before fixing its findings by cause.
- Run tests under the [local run rules](.agents/skills/development/testing/running.md#local-runs) and check types under [type checking](.agents/skills/development/testing/SKILL.md#type-checking).
- [Restore a broken viewer or capture](.agents/skills/visual-debugging/capture.md#restoring-the-instrument) at its owner first.

Follow [compiler ownership](.agents/skills/project/SKILL.md#compiler-ownership) when declaring, computing or consuming a value. Keep the [engine general](.agents/skills/project/SKILL.md#general-engine): a new motion or body changes no engine code. Choose and stage each calculation under [optimization](.agents/skills/optimization/SKILL.md).

Keep deliverables and the checkout clean.

- Write code, comments, documents, commits, issues and pull requests in English.
- Ship one pull request per topic.
- Write no scratch, log or temporary file.

Carry the work to completion under the [workflow](.agents/skills/development/workflow.md#no-waiting).

- Give the user progress updates with the next tool call.
- Get the user's authorization for destructive or outward-facing actions.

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
- Never deviate from a user order or skill on your own judgment. Change a [prescribed method](.agents/skills/development/workflow.md#prescribed-methods) only after a completed round disproves it, and report the contrary result.
- Never weaken a test, visual or physical quality gate, lint rule or monitor to pass a check, such as by widening a test's span or tolerance. Record any tolerance change with justification in the commit body.
- Write the true time in records; never edit one to hide a failure.

Directors, writers and reviewers pursue perfection. Each inspects the work firsthand and rejects every defect or unnatural detail, however small.

## Skills

Read skills as [skill structure](.agents/skills/prompting/structure.md#reading-skills) directs, before starting work and again when the scope changes.

| Skill | Use when |
| --- | --- |
| [3d-modeling](.agents/skills/3d-modeling/SKILL.md) | Change geometry, rigs or assets |
| [benchmark-campaign](.agents/skills/benchmark-campaign/SKILL.md) | Measure AutoMovie on real productions |
| [development](.agents/skills/development/SKILL.md) | Change code, JSDoc, tests or workflows |
| [engine-contracts](.agents/skills/engine-contracts/SKILL.md) | Write or change a service of the engine or the compiler, or its evidence statement |
| [issue-campaign](.agents/skills/issue-campaign/SKILL.md) | Run a broad audit or repeated issue-to-PR rounds |
| [multi-agent](.agents/skills/multi-agent/SKILL.md) | Start, brief or audit authorized subagents, or work as one |
| [optimization](.agents/skills/optimization/SKILL.md) | Design or change a calculation, or reduce its cost |
| [project](.agents/skills/project/SKILL.md) | Decide scope, ownership or commands, or design, review or consume declarations |
| [prompting](.agents/skills/prompting/SKILL.md) | Write a document, issue or PR, or change `AGENTS.md` or a skill |
| [pull-request](.agents/skills/pull-request/SKILL.md) | Commit or push work, or open, update or merge an authorized PR |
| [review](.agents/skills/review/SKILL.md) | Review or self-review |
| [scaffold-prompting](.agents/skills/scaffold-prompting/SKILL.md) | Change instructions shipped to productions, including root skill pages the scaffold copies |
| [visual-debugging](.agents/skills/visual-debugging/SKILL.md) | Inspect pictures or change a viewer or capture |

## Workspace members

Each workspace member's `AGENTS.md` defines what it owns and routes its local skills. Before working in a member, read that file and the local skills it applies to the task.

| Member | Use when |
| --- | --- |
| [archetypes](packages/archetypes/AGENTS.md) | Design or verify model, garment and environment declarations, including sites and physical inputs |
| [cli](packages/cli/AGENTS.md) | Change the scaffold, shipped instructions or launcher |
| [compiler](packages/compiler/AGENTS.md) | Change the executable SDK root, sessions, the database, dependency tracking or stores |
| [config](config/AGENTS.md) | Change shared TypeScript, lint, Vitest or build configuration, or shared test helpers |
| [evidence](packages/evidence/AGENTS.md) | Change the citation checks across a production's story, screenplay and code |
| [exchange](packages/exchange/AGENTS.md) | Decode external media, adopt external motion or export glTF and GLB |
| [film](packages/film/AGENTS.md) | Compile film, place cameras or admit takes |
| [gallery](gallery/AGENTS.md) | Change the scene catalog, playground compositions, takes or scene checks |
| [geometry](packages/geometry/AGENTS.md) | Change shared math, shapes or model and environment queries |
| [host](packages/host/AGENTS.md) | Change production commands, processes or file publication |
| [human](packages/human/AGENTS.md) | Generate, parameterize, rig, research or audit the realistic human figure |
| [interface](packages/interface/AGENTS.md) | Decide whether a type may exist, or change the authoring AST, shared data contracts or shared query registration and read types |
| [kinematics](packages/kinematics/AGENTS.md) | Compile declared motion for any rig, solve poses, schedule clocks, fit paths or audit the compiled motion |
| [motions](packages/motions/AGENTS.md) | Author or verify motion primitives, templates and declaration builders |
| [physics](packages/physics/AGENTS.md) | Change collision, continuous clearance, contact or simulation over compiled shapes |
| [recovery](packages/recovery/AGENTS.md) | Reconstruct meshes or derive Human parameters from photos |
| [render](packages/render/AGENTS.md) | Build, draw, inspect or capture scenes |
| [test](test/AGENTS.md) | Write host scenarios, installed SDK cases or benchmarks |
| [viewer](packages/viewer/AGENTS.md) | Change the interactive inspector, transport or audio playback |
| [website](website/AGENTS.md) | Change site pages, static export or its browser checks |
