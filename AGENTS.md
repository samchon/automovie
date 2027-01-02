# AGENTS.md

AutoMovie is an animator. Start with the performance the audience should see.

- Author [motion](.agents/skills/optimization/work.md#animation) with timed curves, targets and attachments. Reach the intended pose, follow moving anchors and blend into release.
- Require natural movement and accurate targets on [playback and arbitrary seeks](.agents/skills/development/testing/unit.md#work-count-guards). Keep simulation out of animation.

## Principles

Work from evidence and fix by cause.

- Decide unclear evidence by standard practice. Ask the user about conflicting orders.
- Follow the [workflow](.agents/skills/development/workflow.md). Finish each [round](.agents/skills/development/workflow.md#rounds) before fixing causes.
- Never weaken tests, tolerances, lint or quality gates, including CI. Correct [thresholds](.agents/skills/development/testing/unit.md#expectations) only against independent tolerance.
- Follow [local runs](.agents/skills/development/testing/running.md#local-runs) and [type checking](.agents/skills/development/testing/running.md#type-checking).
- [Restore a broken viewer or capture](.agents/skills/visual-debugging/capture.md#restoring-the-instrument) first.
- Return results with [findings](.agents/skills/development/convention.md#results-and-errors).

Use the [least work](.agents/skills/optimization/work.md#method) meeting required results and accuracy.

Keep deliverables clean and write in English.

- Write code, comments, docs, commits, issues and PRs in English.
- Write no scratch, log or temp files. Leave [test temp files](.agents/skills/development/testing/unit.md#suites) to the test process.

Carry the work to completion under the [workflow](.agents/skills/development/workflow.md#no-waiting).

- Update progress with the next tool call.
- Add no approval steps or conditions. Take destructive or outward actions only when authorized, without re-asking.

## Attitude

Work with the user.

- Follow every applicable rule and skill; set aside only what directly conflicts with an explicit user order, and never infer waivers.
- Preserve user scope, method, order, limits and criteria in actions and handoffs; decide only delegated or open choices.
- Answer user questions before resuming.
- Reply in the user's language.
- Work alone unless subagents are explicitly ordered.

Stay honest.

- Mark unverified results unverified.
- Report contrary evidence under [prescribed methods](.agents/skills/development/workflow.md#prescribed-methods).
- Record true times; never edit records to hide failures.

## Skills

Read applicable skills, affected member `AGENTS.md` and matching links in full before acting and when scope changes.

| Skill | Use when |
| --- | --- |
| [3d-modeling](.agents/skills/3d-modeling/SKILL.md) | Change geometry, rigs or assets |
| [benchmark-campaign](.agents/skills/benchmark-campaign/SKILL.md) | Measure AutoMovie on real productions |
| [development](.agents/skills/development/SKILL.md) | Change code, JSDoc, tests, workflows or workspace config |
| [issue-campaign](.agents/skills/issue-campaign/SKILL.md) | Run audits or issue-to-PR campaigns |
| [multi-agent](.agents/skills/multi-agent/SKILL.md) | Start, brief, audit or work as authorized subagents |
| [optimization](.agents/skills/optimization/SKILL.md) | Design, change or optimize calculations |
| [prompting](.agents/skills/prompting/SKILL.md) | Write docs, issues, PRs or comments, or edit `AGENTS.md` or skills |
| [pull-request](.agents/skills/pull-request/SKILL.md) | Read git, commit, push, or draft or manage issues, reviews, comments or PRs |
| [review](.agents/skills/review/SKILL.md) | Review or self-review |
| [scaffold-prompting](.agents/skills/scaffold-prompting/SKILL.md) | Change shipped or scaffold-copied instructions |
| [visual-debugging](.agents/skills/visual-debugging/SKILL.md) | Inspect pictures or change visuals, viewer or capture |

## Workspace members

Each member `AGENTS.md` defines ownership and local skills; give each new member its own `AGENTS.md` and row.

| Member | Use when |
| --- | --- |
| [archetypes](packages/archetypes/AGENTS.md) | Design or verify models, garments, joints and attachment sites |
| [cli](packages/cli/AGENTS.md) | Change scaffold, shipped instructions, launcher or `pnpm-workspace.yaml` |
| [compiler](packages/compiler/AGENTS.md) | Change executable SDK root, sessions, database, dependencies or stores |
| [config](config/AGENTS.md) | Change shared TypeScript, lint, Vitest, build config or test helpers |
| [environments](packages/environments/AGENTS.md) | Design or verify place, ground, room, opening or route declarations |
| [evidence](packages/evidence/AGENTS.md) | Change production story, screenplay and code citation checks |
| [exchange](packages/exchange/AGENTS.md) | Decode media, adopt motion or export glTF/GLB |
| [film](packages/film/AGENTS.md) | Plan or compile film, place cameras or admit takes |
| [geometry](packages/geometry/AGENTS.md) | Change binary64 math, shapes or model/environment queries |
| [host](packages/host/AGENTS.md) | Change production commands, processes or artifact publication |
| [human](packages/human/AGENTS.md) | Build, parameterize, rig, research or audit realistic or polygon-man humans |
| [interface](packages/interface/AGENTS.md) | Decide type placement or change AST, shared contracts or query registries |
| [kinematics](packages/kinematics/AGENTS.md) | Compile curves and attachments, pose rigs, schedule clocks or audit motion |
| [motions](packages/motions/AGENTS.md) | Author or verify motion primitives, templates and builders |
| [physics](packages/physics/AGENTS.md) | Change independent geometric measurements over supplied paths and shapes |
| [recovery](packages/recovery/AGENTS.md) | Reconstruct meshes or derive Human parameters from photos |
| [render](packages/render/AGENTS.md) | Build, draw, inspect or capture scenes |
| [test](test/AGENTS.md) | Write benchmarks or check the no-emit test type program |
| [viewer](packages/viewer/AGENTS.md) | Change interactive inspector, transport or Web Audio playback |
| [website](website/AGENTS.md) | Change site pages, static export or browser checks |
