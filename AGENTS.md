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

Compute each value once, at the first stage that has all its inputs, and only for a consumer that uses it. [Prepare motion in stages and sample it by time](packages/motions/.agents/skills/optimization/SKILL.md#prepare-by-input). Prefer closed forms. Simulate only a response that kinematic motion cannot show, and only over its interval.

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

Before working in a folder with its own `AGENTS.md`, such as a package, `test/` or `website/`, read that file and the local skills it applies to the task.

| Skill | Use when |
| --- | --- |
| [3d-modeling](.agents/skills/3d-modeling/SKILL.md) | Change geometry, rigs, assets, materials or lighting |
| [Archetypes](packages/archetypes/AGENTS.md) | Design or optimize parametric models, interaction sites and physical properties |
| [benchmark-campaign](.agents/skills/benchmark-campaign/SKILL.md) | Measure AutoMovie on real productions |
| [development](.agents/skills/development/SKILL.md) | Change code, JSDoc, tests or workflows |
| [Exchange](packages/exchange/AGENTS.md) | Decode external media, adopt external motion or export glTF and GLB |
| [Human](packages/human/AGENTS.md) | Generate, parameterize, rig, research or audit the realistic human figure |
| [issue-campaign](.agents/skills/issue-campaign/SKILL.md) | Run a broad audit or repeated issue-to-PR rounds |
| [Motions](packages/motions/AGENTS.md) | Design or verify action laws, compose templates, implement primitives or compile motion |
| [multi-agent](.agents/skills/multi-agent/SKILL.md) | Start, brief or audit authorized subagents, or work as one |
| [project](.agents/skills/project/SKILL.md) | Decide scope, package ownership or commands |
| [prompting](.agents/skills/prompting/SKILL.md) | Write a document, issue or PR, or change `AGENTS.md` or a skill |
| [pull-request](.agents/skills/pull-request/SKILL.md) | Push, open, update or merge an authorized PR |
| [review](.agents/skills/review/SKILL.md) | Review or self-review |
| [scaffold-prompting](.agents/skills/scaffold-prompting/SKILL.md) | Change instructions shipped to productions |
| [visual-debugging](.agents/skills/visual-debugging/SKILL.md) | Inspect pictures or change a viewer or capture |
