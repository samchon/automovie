# AGENTS.md

`automovie` lets an LLM write a screenplay and author deterministic staging and motion hints for video diffusion. A commission may end at a screenplay, such a hint, a standalone asset or a finished video.

## Principles

Work from evidence and fix by cause.

- When evidence leaves the answer unclear or sources conflict, decide by the field's standard practice. Ask the user only about a conflict with a user order.
- Follow the [workflow](.agents/skills/development/workflow.md). Finish each [round](.agents/skills/development/workflow.md#rounds) before fixing its findings by cause.
- When a change can affect the appearance of a realistic person, follow [Human inspection](packages/human/.agents/skills/inspection/SKILL.md) even if the change is in a shared dependency.
- Run tests under the [local run rules](.agents/skills/development/testing/running.md#local-runs) and check types under [type checking](.agents/skills/development/testing/running.md#type-checking).
- [Restore a broken viewer or capture](.agents/skills/visual-debugging/capture.md#restoring-the-instrument) at its owner first.

AutoMovie is no simulator, so calculate as little as the picture needs. Declare paths, cycles, constraints and a base motion first, and [choose any further calculation](.agents/skills/optimization/work.md#method) by what these cannot show. Give each result together with its [findings](.agents/skills/development/convention.md#results-and-errors).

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
- Never weaken a test, tolerance, visual or physical quality gate, lint rule or monitor to pass a check. If a test demands more precision than the picture requires, derive a new [tolerance](.agents/skills/optimization/solving.md#tolerance) independently of the failing result. Preserve regression inputs and exact requirements. Verify accuracy and reduced work together. Record any tolerance change with justification in the commit body.
- Write the true time in records; never edit one to hide a failure.

Directors, writers and reviewers inspect the work firsthand and reject every defect or unnatural detail, however small.

## Skills

Follow only the links that match the task, before starting work and again when the scope changes.

| Skill | Use when |
| --- | --- |
| [3d-modeling](.agents/skills/3d-modeling/SKILL.md) | Change geometry, rigs or assets |
| [benchmark-campaign](.agents/skills/benchmark-campaign/SKILL.md) | Measure AutoMovie on real productions |
| [development](.agents/skills/development/SKILL.md) | Change code, JSDoc, tests or workflows |
| [issue-campaign](.agents/skills/issue-campaign/SKILL.md) | Run a broad audit or repeated issue-to-PR rounds |
| [multi-agent](.agents/skills/multi-agent/SKILL.md) | Start, brief or audit authorized subagents, or work as one |
| [optimization](.agents/skills/optimization/SKILL.md) | Design or change a calculation, or reduce its cost |
| [prompting](.agents/skills/prompting/SKILL.md) | Write a document, issue or PR, or change `AGENTS.md` or a skill |
| [pull-request](.agents/skills/pull-request/SKILL.md) | Commit or push work, or open, update or merge an authorized PR |
| [review](.agents/skills/review/SKILL.md) | Review or self-review |
| [scaffold-prompting](.agents/skills/scaffold-prompting/SKILL.md) | Change instructions shipped to productions, including root skill pages the scaffold copies |
| [visual-debugging](.agents/skills/visual-debugging/SKILL.md) | Inspect pictures, change what appears in them or change a viewer or capture |

## Workspace members

Each workspace member's `AGENTS.md` defines what it owns and routes its local skills. Before working in a member, read that file and the local skills it applies to the task. Give a new member its own `AGENTS.md` and a row in this table.

| Member | Use when |
| --- | --- |
| [archetypes](packages/archetypes/AGENTS.md) | Design or verify model, garment and environment declarations, including sites and physical inputs |
| [cli](packages/cli/AGENTS.md) | Change the scaffold, shipped instructions or launcher |
| [compiler](packages/compiler/AGENTS.md) | Change the executable SDK root, sessions, the database, dependency tracking or stores |
| [config](config/AGENTS.md) | Change shared TypeScript, lint, Vitest or build configuration, or shared test helpers |
| [evidence](packages/evidence/AGENTS.md) | Change the citation checks across a production's story, screenplay and code |
| [exchange](packages/exchange/AGENTS.md) | Decode external media, adopt external motion or export glTF and GLB |
| [film](packages/film/AGENTS.md) | Compile film, place cameras or admit takes |
| [geometry](packages/geometry/AGENTS.md) | Change shared math, shapes or model and environment queries |
| [host](packages/host/AGENTS.md) | Change production commands, processes or file publication |
| [human](packages/human/AGENTS.md) | Generate, parameterize, rig, research or audit the human figure, realistic or as the polygon man |
| [interface](packages/interface/AGENTS.md) | Decide whether a type may exist, or change the authoring AST, shared data contracts or shared query registration and read types |
| [kinematics](packages/kinematics/AGENTS.md) | Compile declared motion for any rig, solve poses, schedule clocks, fit paths or audit the compiled motion |
| [motions](packages/motions/AGENTS.md) | Author or verify motion primitives, templates and declaration builders |
| [physics](packages/physics/AGENTS.md) | Change collision, continuous clearance, contact or simulation over compiled shapes |
| [recovery](packages/recovery/AGENTS.md) | Reconstruct meshes or derive Human parameters from photos |
| [render](packages/render/AGENTS.md) | Build, draw, inspect or capture scenes |
| [test](test/AGENTS.md) | Write benchmarks or check the no-emit test type program |
| [viewer](packages/viewer/AGENTS.md) | Change the interactive inspector, transport or audio playback |
| [website](website/AGENTS.md) | Change site pages, static export or its browser checks |
