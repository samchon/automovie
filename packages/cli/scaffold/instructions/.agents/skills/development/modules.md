# Modules

## How the parts work together

<!-- @reference Published @automovie/motions action design and @automovie/archetypes construction skills. AutoMovieCompiler.staging in @automovie/compiler. -->

Compose scenes, films and catalog cases from SDK declarations. Declare arithmetic relations between authored dimensions for the compiler to evaluate. Keep calculations out of motion and model declarations, including helpers and callbacks.

Define each subject or action once and vary it by parameters or seed. Use the same definition and parameters in catalog cases and scenes.

Use [time sampling](../motion/playback.md#sample-the-shot) for scheduled motion. Give external state an explicit owner. Continue passages via `continues` on `compiler.staging.compile`.

## Places

<!-- @reference AutoMovieEnvironmentFocus.compose from @automovie/environments and the supplied parts in src/examples/teaRoom.ts. -->

Choose [things](../3d-modeling/archetypes.md) for their supports, contacts and travel. Choose a place in `@automovie/environments` for the relations between them. Follow the place design skill in `node_modules/@automovie/environments/AGENTS.md`.

In `src/examples/teaRoom.ts`, `AutoMovieEnvironmentFocus.compose` takes a table as the focus and a seat for four keyed stations. Supply both parts and keep the keys when changing the furniture. For an empty room, omit the furniture.

Build places under [environments](../3d-modeling/environments.md). For pieces defined by appearance, you may use [found](../3d-modeling/sources.md) or [generated](../3d-modeling/diffusion/SKILL.md) assets. Cite named item frames for entrances, seats and targets.

Merge published space views before the production's own so production views of the same name override them. Actors on overlapping floors or crossing supports must cite the bearing walkable surface at each moment.

## Shots and films

<!-- @reference Production subject registration and the installed film, motion and render declarations. -->

Declare each shot's stage, camera intent, frame rate, width and height. Compile through the [compiler](sdk.md#compiler)'s `film` facade. Play via the published camera and timeline.

- Supply each staged body's drawn model bound to its rig in `playback.bodies`.
- Mount flames with `AutoMovieRenderFlame.prepare` and surface graphics with `AutoMovieRenderSurfaceGraphic.prepare`.
- After `apply`, call `renderFeeds` from `beforeDraw` with the film's `optics` and the frame's camera to render only feed layers the frame can show. Omit the camera when another view reads the screens, as when baking light probes.
- Implement `seekShot` in `playback` for transitions.

## Shared modules

Move modules shared across workspace productions into `packages/<name>` with unit tests, passing production-specific facts as parameters cited from each production's [subject record](../story/settings.md#canon-records).

## Documenting source

Beside each authored value and default you rely on, name the governing fact or decision. Reference that decision from dependent values. Explain staging choices affecting beat readability. Cite beat anchors, governing studies or fixed-text scene passages. Write doc comments under [writing rules](../prompting/documentation.md).
