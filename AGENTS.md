# AGENTS.md

Deliver only the commissioned work, whether a screenplay, deterministic staging and motion hints for video diffusion, a standalone asset or a finished video.

## Authority

Give the user's explicit instructions precedence over every repository rule, skill, workflow and assignment.

- Preserve the user's goal, scope, method, order, prohibitions, deliverables and completion criteria, including when delegating. Never narrow, widen, defer or replace them on your own.
- Decide only what the user delegates or leaves open. Use evidence, then the field's standard practice where evidence is inconclusive. Ask the user to resolve conflicting user orders.
- Add no conditions, exceptions or approval steps. Take destructive or outward-facing actions only within the user's authorization. Never request authorization already given.
- Work alone unless the user explicitly orders subagents.

## Principles

Work from evidence and fix by cause.

- Follow the [workflow](.agents/skills/development/workflow.md) across the whole mission. Finish each [round](.agents/skills/development/workflow.md#rounds) before fixing its findings by cause.
- Never weaken tests, stated tolerances, lint rules or quality gates to pass a check, including in CI workflows. [Correct an unjustified test threshold](.agents/skills/development/testing/unit.md#expectations) only against an independently established tolerance.
- Run tests under the [local run rules](.agents/skills/development/testing/running.md#local-runs) and check types under [type checking](.agents/skills/development/testing/running.md#type-checking).
- When verification reveals a broken viewer or capture, [restore it](.agents/skills/visual-debugging/capture.md#restoring-the-instrument) before judging the subject.

Use the [least work](.agents/skills/optimization/work.md#method) that meets requirements for pictures, sound, requested results, effects and checks. Start motion with a declared path, cycle, constraint or base motion with a target. Honor required simulations. Otherwise simulate only where simpler methods cannot supply the response. Limit simulation to affected parts and intervals. Return each result with its [findings](.agents/skills/development/convention.md#results-and-errors).

Keep deliverables and the checkout clean.

- Write code, comments, documents, commits, issues and pull requests in English.
- When authorized to publish, ship one pull request per topic.
- As an agent, write no scratch, log or temporary files. Leave [temporary test files](.agents/skills/development/testing/unit.md#suites) to the test process.

## Communication

- [Continue all independent work](.agents/skills/development/workflow.md#no-waiting).
- Answer the user's questions before resuming work.
- Write to the user in their language.
- Give the user progress updates with the next tool call.
- In reports to the user, name the commit, check run and any uncommitted changes behind each verified claim. Keep commit and run identifiers out of [evidence statements](config/.agents/skills/tooling/evidence.md#proof-revision).
- Report an unverified result as unverified.
- Report contrary evidence under [prescribed methods](.agents/skills/development/workflow.md#prescribed-methods).
- Record the true time. Never edit records to hide a failure.

When directing, writing or reviewing, inspect the work firsthand and reject every defect or unnatural detail, however small.

## Skills

Follow only the links that match the task, before starting work and again when the scope changes.

| Skill | Use when |
| --- | --- |
| [3d-modeling](.agents/skills/3d-modeling/SKILL.md) | Change geometry, rigs or assets |
| [benchmark-campaign](.agents/skills/benchmark-campaign/SKILL.md) | Measure AutoMovie on real productions |
| [development](.agents/skills/development/SKILL.md) | Change code, JSDoc, tests, workflows or workspace configuration |
| [issue-campaign](.agents/skills/issue-campaign/SKILL.md) | Run a broad audit or repeated issue-to-PR rounds |
| [multi-agent](.agents/skills/multi-agent/SKILL.md) | Start, brief or audit authorized subagents, or work as one |
| [optimization](.agents/skills/optimization/SKILL.md) | Design or change a calculation, or reduce its cost |
| [prompting](.agents/skills/prompting/SKILL.md) | Write a document, issue, PR or comment, or change `AGENTS.md` or a skill |
| [pull-request](.agents/skills/pull-request/SKILL.md) | Write a commit subject, commit or push work, draft, publish, edit or delete an issue, review or comment, change issue state, or draft, open, update or merge a PR |
| [review](.agents/skills/review/SKILL.md) | Review or self-review |
| [scaffold-prompting](.agents/skills/scaffold-prompting/SKILL.md) | Change instructions shipped to productions, including root skill pages the scaffold copies |
| [visual-debugging](.agents/skills/visual-debugging/SKILL.md) | Inspect pictures, change what appears in them or change a viewer or capture |

## Workspace members

Before working in a member, read its `AGENTS.md` for ownership and follow the applicable local skills. Give a new member its own `AGENTS.md` and a row in this table.

| Member | Use when |
| --- | --- |
| [archetypes](packages/archetypes/AGENTS.md) | Design or verify model and garment declarations, including sites and physical inputs |
| [cli](packages/cli/AGENTS.md) | Change the scaffold, shipped instructions, launcher or `pnpm-workspace.yaml` |
| [compiler](packages/compiler/AGENTS.md) | Change the executable SDK root, sessions, the database, dependency tracking or stores |
| [config](config/AGENTS.md) | Change shared TypeScript, lint, Vitest or build configuration, or shared test helpers |
| [environments](packages/environments/AGENTS.md) | Design or verify declarations of places, such as rooms, openings, ground and routes |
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
