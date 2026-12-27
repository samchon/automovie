# Modules

## How the parts work together

<!-- @reference Published @automovie/motions action design and @automovie/archetypes construction skills. AutoMovieCompiler.staging in @automovie/compiler. -->

Compose scenes, films and catalog cases from SDK declarations. Simple arithmetic may relate authored dimensions of a model. Keep calculations out of motion declarations, including helpers and callbacks. The compiler tracks dependencies and reuses results. The engine performs the remaining calculations.

Keep one definition per subject or action, varied by parameters or seed, and use the same definition and parameters in catalog cases as in scenes. Use [time sampling](../motion/playback.md#sample-the-shot) for scheduled motion, give external state an explicit owner and continue prior passages via `continues` on `compiler.staging.compile`.

## Places

Build places under [environments](../3d-modeling/environments.md) (look-defined pieces may also be [found](../3d-modeling/sources.md) or [generated](../3d-modeling/diffusion/SKILL.md)), citing named item frames for entrances, seats and targets.

Merge published space views before the production's own so production views of the same name override them. Actors on overlapping floors or crossing supports must cite the bearing walkable surface at each moment.

## Shots and films

<!-- @reference Production subject registration and the installed film, motion and render declarations. -->

Declare each shot's stage, camera intent, frame rate, width and height, compile through the [compiler](sdk.md#compiler)'s `film` facade and play via the published camera and timeline:

- Supply each staged body's drawn model bound to its rig in `playback.bodies`.
- Mount flames with `AutoMovieRenderFlame.prepare` and surface graphics with `AutoMovieRenderSurfaceGraphic.prepare`, calling `renderFeeds` with the film's `optics` and the frame's camera from `beforeDraw` after `apply` so feed layers render, and only those that the frame can show. Leave the camera out where another view reads the screens, such as a bake of light probes.
- Implement `seekShot` in `playback` for transitions.

## Shared modules

Move modules shared across workspace productions into `packages/<name>` with unit tests, passing production-specific facts as parameters cited from each production's [subject record](../story/settings.md#canon-records).

## Documenting source

Beside each authored value and relied-on default, name its governing fact or decision (and reference that decision from dependent values), explain staging choices affecting beat readability and cite beat anchors, governing studies or fixed-text scene passages. Write doc comments under [writing rules](../prompting/documentation.md).
