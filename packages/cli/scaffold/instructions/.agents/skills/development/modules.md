# Modules

## How the parts work together

Compose scenes, films and catalog cases from SDK declarations. Simple arithmetic may relate authored parameters. Leave algorithms, physical calculations, optimization and reuse to the compiler, including inside helpers and callbacks.

Use one definition per subject or action, and vary it through parameters or a seed. Name an entity capability for what it does and to whom. A catalog case uses the same capability and parameter kinds as the scene it verifies.

Use [time sampling](../motion/playback.md#sample-the-shot) for scheduled motion, and give any state outside motion an explicit owner. Start a continuation from the prior film's final state snapshots.

## Places

Build a place as [environments](../3d-modeling/environments.md) sets out. A piece defined by its looks may also be [found](../3d-modeling/sources.md) or [generated](../3d-modeling/diffusion/SKILL.md). Cite the named frames of the place's items for entrances, seats and other motion targets.

Merge the views its spaces publish before the production's own, so a production view of the same name replaces the published one.

Actors who use overlapping floors or cross between supports cite the walkable surfaces they stand on in their staged support windows.

## Shots and films

<!-- @reference Production subject registration and the installed film, motion and render declarations. -->

Declare each shot with its stage, camera intent, frame rate, width and height. Compile the film through the [compiler](sdk.md#compiler)'s `film` facade and play it by the published camera and timeline.

- Return each performer's scene path in `inspectionPerformance` from the film's `create`. When the film has a Human performer, also return the compiled performance as `humanPerformance`, and pass `AutoMovieRenderFilm.subjects` in `src/subjects.ts` the reader that turns it into verdicts. Check a film without one through [`motion.audit.continuity`](../production/checks.md#acting-rhythm-checks).
- Mount a shot's flames with `AutoMovieRenderFlame.prepare` and its surface graphics with `AutoMovieRenderSurfaceGraphic.prepare`. Call the graphics' `renderFeeds` with the film's `optics` from the film's `beforeDraw`, or its feed layers stay empty.
- Implement `seekShot` for transitions in `playback`.

## Shared modules

Move modules that workspace productions share to `packages/<name>` with their unit tests. Pass facts that vary by production as parameters. Each consumer supplies and cites them from its own [subject record](../story/document-layout.md#canon-records).

## Documenting source

Beside each authored value and relied-on default, name the fact or decision it realizes, and refer to that decision from dependent values. Explain a staging choice that changes how a beat reads. Cite the beat anchor and any governing study. For fixed text without an anchor, cite the scene file and identify the passage.

Write doc comments under the [writing rules](../prompting/documentation.md). State what a caller must supply, which effects and failures to expect and the units, frames and clock origins of numerical inputs.
