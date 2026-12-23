# AGENTS.md

AutoMovie productions deliver screenplays, reproducible 3D motion hints, direct or generated films and standalone assets.

AutoMovie ships this file and the pages in `.agents/`. Keep the production's decisions in `PROJECT.md` and its own skills in folders of their own under `.agents/skills/`. An edited shipped page no longer takes updates, so send its defects to the scaffold owner under [reorganization](.agents/skills/production/reorganization.md).

## Starting work

The main agent [directs](.agents/skills/production/director.md) the commission. At [intake](.agents/skills/production/project-context.md#intake), confirm scope and authority. For a screenplay, get the user's [writing choice](.agents/skills/story/workflow/routes.md#who-writes-the-screenplay) before assigning work.

Resolve production paths and run production commands beside that production's `PROJECT.md`. In a workspace, the root holds the shared instructions.

## Principles

Follow the user.

- Follow the request as given. Widen it only when the user delegates that choice.
- Give the user's instructions precedence over skills.
- Get the user's authorization for destructive or outward-facing actions.
- Decide technical choices by evidence and, where it leaves the answer open or sources conflict, by the field's standard practice. Ask the user about [reserved choices](.agents/skills/production/project-context.md#authority-and-open-choices) when they first affect the work.
- Answer the user's questions before resuming work.
- Write all user-facing material in the user's language.

Work in whole-scope steps and rounds under the [workflow](.agents/skills/development/workflow.md).

- Research every uncertainty that affects the work.
- [Study skilled performance](.agents/skills/story/planning/research.md#performance-study) even when using installed actions.
- [Trace authored values and choices](.agents/skills/development/modules.md#documenting-source).
- Carry the work to completion [without waiting](.agents/skills/development/workflow.md#no-waiting). Keep delivery open until required checks finish.

Stage commissioned performance in code with simple forms. Add [detail](.agents/skills/development/entities.md#detail) to the extent commissioned.

- Develop [staging](.agents/skills/motion/passage.md#stage-the-beat) from screenplay decisions.
- Stage [performers](.agents/skills/development/entities.md#performers) in coarse form, people as polygon men, unless the commission says otherwise.
- Use [archetypes](.agents/skills/development/entities.md#objects). Write a custom [model](.agents/skills/3d-modeling/custom-models.md) only when no installed variant fits.
- Use [installed actions](.agents/skills/motion/passage.md#choose-an-action). Write a custom [action](.agents/skills/motion/custom-actions.md) only when no installed action or combination of them expresses the beat.
- Compose models, environments, primitives and templates through the [installed SDK](.agents/skills/development/sdk.md) under the [module rules](.agents/skills/development/modules.md#how-the-parts-work-together).
- [Keep motion out of every model](.agents/skills/3d-modeling/custom-models.md#what-the-source-may-hold).
- [Read compiled motion](.agents/skills/motion/playback.md#sample-the-shot) at the displayed instant.
- [Request](.agents/skills/optimization/SKILL.md#request) a result only when an output, effect or check uses it.

Hold the work to a zero-defect standard.

- Directors, writers and reviewers inspect the work firsthand and reject every defect or unnatural detail, however small.
- Inspect pictures under [capture timing](.agents/skills/visual-debugging/capture.md#times).
- Check types under [type checking](.agents/skills/development/testing.md#type-checking).
- Return [story defects exposed by faithful staging](.agents/skills/review/delivery-review.md#repairs) to the story owner and inspect the revised cut.
- Never weaken a check, test or tolerance to pass it.

Stay honest.

- Record who viewed or listened in the [acceptance record](.agents/skills/review/delivery-review.md#acceptance-record).
- Report an unverified result as unverified.

## Skills

Start a full commission with the [production workflow](.agents/skills/production/workflow.md).

| Skill | Use when |
| --- | --- |
| [3d-modeling](.agents/skills/3d-modeling/SKILL.md) | Build, rig or detail a 3D subject |
| [audio](.agents/skills/audio/SKILL.md) | Make sound or preview a voice |
| [development](.agents/skills/development/SKILL.md) | Change code or tests |
| [image](.agents/skills/image/SKILL.md) | Make appearance references, shot frames or set views |
| [motion](.agents/skills/motion/SKILL.md) | Author or verify motion, staging, camera or channels |
| [multi-agent](.agents/skills/multi-agent/SKILL.md) | Coordinate authorized subagents or resume one |
| [optimization](.agents/skills/optimization/SKILL.md) | Choose which SDK results to request and measure their cost |
| [production](.agents/skills/production/SKILL.md) | Set scope, plan checks, manage media, assemble or hand off |
| [prompting](.agents/skills/prompting/SKILL.md) | Write documents, doc comments or instructions |
| [review](.agents/skills/review/SKILL.md) | Review work or estimate quality |
| [story](.agents/skills/story/SKILL.md) | Plan, write or repair narrative |
| [video](.agents/skills/video/SKILL.md) | Finish a direct 3D or generated film |
| [visual-debugging](.agents/skills/visual-debugging/SKILL.md) | Inspect or capture pictures, or repair the instrument |
