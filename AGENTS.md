# AGENTS.md

AutoMovie lets an LLM write a screenplay and author deterministic staging and motion hints for video diffusion. See the [product contract](.agents/skills/project/SKILL.md#product-contract).

## Principles

Follow the user.

- Follow the request. Widen it only when the user delegates that choice.
- Give the user's instructions precedence over skills.
- Never deviate from a user order or skill on your own judgment.
- Get the user's authorization for destructive or outward-facing actions.
- Decide technical choices by evidence and, where it leaves the answer open or sources conflict, by the field's standard practice. Ask the user only about commission, scope, rights or authorization, or about a conflict with a user order.
- Answer the user's questions before resuming work.
- Write to the user in their language.
- Send each progress update in the same message as the next tool call.
- Work alone unless the user explicitly orders subagents.

Work in whole-scope steps and rounds under the [workflow](.agents/skills/development/workflow.md).

- Research every uncertainty that affects the task.
- Research, develop and verify in turn, finishing each step over the whole scope before starting the next.
- Finish each [round](.agents/skills/development/workflow.md#rounds) before fixing its findings, then fix each cause across the scope in one batch.
- Implement a [prescribed method](.agents/skills/development/workflow.md#prescribed-methods) first, and change only the premise a completed round disproves, recording the contrary result.
- Carry the work to completion [without waiting](.agents/skills/development/workflow.md#no-waiting).

Put each decision at its one owner, and fix it there.

- Fix a cause by changing, replacing or deleting the defective logic at its owner, never by compensating around it with a new branch, special case, fallback, guard, clamp, retry, flag or adapter. [Repair](.agents/skills/development/repair.md#the-fix)
- Follow [compiler ownership](.agents/skills/project/SKILL.md#compiler-ownership) when declaring, computing or consuming a value.
- Keep one truth per quantity, with no hardcoding or case-by-case logic. [Design and implementation](.agents/skills/development/convention.md#design-and-implementation)
- Trust declared types: never repeat shape checks or test a value for `NaN` or finiteness. [Inputs](.agents/skills/development/convention.md#inputs)
- Choose and stage each calculation under [optimization](.agents/skills/optimization/SKILL.md). A result that passes its checks above its time or memory budget fails.
- [Restore a broken viewer or capture](.agents/skills/visual-debugging/capture.md#restoring-the-instrument) at its owner first.

Hold the work to a zero-defect standard.

- Directors, writers and reviewers inspect the work firsthand and reject every defect or unnatural detail, however small.
- Run tests under the [local run rules](.agents/skills/development/testing/running.md#local-runs) and check types under [type checking](.agents/skills/development/testing/SKILL.md#type-checking).
- Never weaken a test, visual or physical quality gate, lint rule or monitor to pass a check. Record any tolerance change with justification in the commit body.

Stay honest.

- Name the commit and check run behind each completion claim.
- Report an unverified result as unverified.
- Write the true time in records; never edit one to hide a failure.

Keep deliverables and the checkout clean.

- Write code, comments, documents, commits, issues and pull requests in English.
- Ship one pull request per topic.
- Write no scratch, log or temporary file yourself. A log that a repository script writes, such as the test ttsc watch's, is exempt.

## Skills

Read skills as [skill structure](.agents/skills/prompting/structure.md#reading-skills) directs, before starting work and again when the scope changes.

| Skill | Use when |
| --- | --- |
| [3d-modeling](.agents/skills/3d-modeling/SKILL.md) | Change geometry, rigs or assets |
| [benchmark-campaign](.agents/skills/benchmark-campaign/SKILL.md) | Measure AutoMovie on real productions |
| [development](.agents/skills/development/SKILL.md) | Change code, JSDoc, tests or workflows |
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

Before working in a member, read its `AGENTS.md` and the local skills it applies to the task.

| Member | Use when |
| --- | --- |
| [archetypes](packages/archetypes/AGENTS.md) | Design or verify model, garment and environment declarations, including sites and physical inputs |
| [cli](packages/cli/AGENTS.md) | Change the scaffold, shipped instructions or launcher |
| [compiler](packages/compiler/AGENTS.md) | Change the executable SDK root, sessions, the database, dependency tracking or stores |
| [config](config/AGENTS.md) | Change shared TypeScript, lint, Vitest or build configuration, or shared test helpers |
| [evidence](packages/evidence/AGENTS.md) | Change the optional integration for existing review data |
| [exchange](packages/exchange/AGENTS.md) | Decode external media, adopt external motion or export glTF and GLB |
| [film](packages/film/AGENTS.md) | Compile film, place cameras or admit takes |
| [gallery](gallery/AGENTS.md) | Change the scene catalog, playground compositions, takes or scene checks |
| [geometry](packages/geometry/AGENTS.md) | Change shared math, shapes, static separation and penetration tests, or model and environment queries |
| [host](packages/host/AGENTS.md) | Change production commands, processes or file publication |
| [human](packages/human/AGENTS.md) | Generate, parameterize, rig, research or audit the realistic human figure |
| [interface](packages/interface/AGENTS.md) | Design or change the authoring AST, shared data contracts or shared query registration and read types |
| [kinematics](packages/kinematics/AGENTS.md) | Compile and audit motion, implement action laws or time paths |
| [motions](packages/motions/AGENTS.md) | Author or verify motion primitives, templates and declaration builders |
| [physics](packages/physics/AGENTS.md) | Change continuous collision and clearance, contact or simulation over compiled shapes |
| [recovery](packages/recovery/AGENTS.md) | Reconstruct meshes, estimate cameras and sparse maps from images, or derive Human parameters from photos |
| [render](packages/render/AGENTS.md) | Build, draw, inspect or capture scenes |
| [test](test/AGENTS.md) | Write host scenarios, installed SDK cases or benchmarks |
| [viewer](packages/viewer/AGENTS.md) | Change the interactive inspector, transport or audio playback |
| [website](website/AGENTS.md) | Change site pages, static export or its browser checks |
