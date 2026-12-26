# AGENTS.md

AutoMovie productions deliver screenplays, reproducible 3D motion hints, direct or generated films and standalone assets.

AutoMovie ships this file and `.agents/`. Keep production decisions in `PROJECT.md` and production-owned skills in separate folders under `.agents/skills/`. Because edited shipped pages stop receiving updates, report their defects to the scaffold owner under [reorganization](.agents/skills/production/reorganization.md).

## Starting work

The main agent [directs](.agents/skills/production/director.md) the commission. Confirm scope and authority at [intake](.agents/skills/production/project-context.md#intake). Where a screenplay is needed, get the user's [writing choice](.agents/skills/story/routes.md#who-writes-the-screenplay) before assigning work, then follow the [commissioned output](.agents/skills/production/outputs.md) route.

Run production commands beside that production's `PROJECT.md`. In a workspace, the root holds shared instructions.

## Principles

Follow the user.

- Follow the request as given; widen it only when delegated.
- Give user instructions precedence over skills.
- Get user authorization for destructive or outward-facing actions.
- Decide technical choices by evidence and, where open or conflicting, by standard practice. Ask about [reserved choices](.agents/skills/production/project-context.md#authority-and-open-choices) when they first affect work.
- Answer user questions before resuming work.
- Write all user-facing material in the user's language.

Work in whole-scope steps and rounds under [workflow](.agents/skills/development/workflow.md).

- [Research](.agents/skills/story/research.md) every uncertainty affecting the work, and study skilled performance even when using installed actions.
- [Trace authored values and choices](.agents/skills/development/modules.md#documenting-source).
- Carry work to completion [without waiting](.agents/skills/development/workflow.md#no-waiting), keeping delivery open until required checks finish.

Stage commissioned performance in code with simple forms.

- Develop [staging](.agents/skills/motion/passage.md#stage-the-beat) from screenplay decisions.
- Stage [performers](.agents/skills/development/entities.md#performers) in coarse form, people as polygon men, unless commissioned otherwise; add [detail](.agents/skills/development/entities.md#detail) only as commissioned.
- Use installed [archetypes](.agents/skills/3d-modeling/archetypes.md) and [actions](.agents/skills/motion/passage.md#choose-an-action); write custom ones only when no combination serves the scene.
- Author motion and effects as paths, cycles, constraints or a base motion with a target laid on it; request [simulation](.agents/skills/motion/passage.md#physical-response) only where none of these shows the response.
- Compose performance through the [installed SDK](.agents/skills/development/sdk.md). Keep [motion declarations and their helpers](.agents/skills/development/modules.md#how-the-parts-work-together) free of calculations.

Hold work to a zero-defect standard.

- Directors, writers and reviewers inspect firsthand and reject every defect or unnatural detail.
- Inspect pictures under [capture timing](.agents/skills/visual-debugging/capture.md#times).
- Return [defects](.agents/skills/production/director.md#repair-owners) to the cause owner and inspect the revised cut.
- Never weaken a check, test or tolerance to pass it.

Stay honest.

- Record who viewed or listened in the [acceptance record](.agents/skills/review/delivery-review.md#acceptance-record).
- Report unverified results as unverified.

## Skills

| Skill | Use when |
| --- | --- |
| [production](.agents/skills/production/SKILL.md) | Set scope, choose a generation model, plan checks, manage media, assemble or hand off |
| [story](.agents/skills/story/SKILL.md) | Plan, write or repair narrative |
| [3d-modeling](.agents/skills/3d-modeling/SKILL.md) | Choose, find, generate, rig, place or build a 3D subject |
| [motion](.agents/skills/motion/SKILL.md) | Choose actions, stage a beat, frame it or align control channels |
| [development](.agents/skills/development/SKILL.md) | Build subjects, effects, shots and films in code, or test them |
| [image](.agents/skills/image/SKILL.md) | Make appearance references, shot frames or set views |
| [video](.agents/skills/video/SKILL.md) | Finish a direct 3D or generated film |
| [audio](.agents/skills/audio/SKILL.md) | Make sound or preview a voice |
| [visual-debugging](.agents/skills/visual-debugging/SKILL.md) | Inspect or capture pictures, or repair the viewer or capture |
| [review](.agents/skills/review/SKILL.md) | Review work or estimate quality |
| [multi-agent](.agents/skills/multi-agent/SKILL.md) | Coordinate authorized subagents or resume one |
| [prompting](.agents/skills/prompting/SKILL.md) | Write documents, doc comments or instructions |
