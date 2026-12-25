# Direct film look

Finish scenes after coarse-form [approval](../../development/entities.md#detail), verifying the look in the decisive passage before detailing the rest. Choose forms for the nearest required view, [source, generate or build](../../3d-modeling/SKILL.md) needed detail and finish [materials](../../3d-modeling/parts.md#materials) under scene light.

## Moving parts

Keep each performer's accepted rig and proportions, using the model's detail option (such as Human detail) or [binding](../../3d-modeling/rigging.md#binding) a new skin to commissioned controls. After changing skin or build, recheck grips, gaze and support contacts on the deformed skin across film poses.

Give adopted models contact surfaces and moving nodes under [import](../../3d-modeling/conditioning.md#import), and exercise every moving part to check pivots and contacts.

## Clothing and hair

<!-- @reference Garment archetypes (`AutoMovieArchetypeCoat`, `Dress`, `Hoodie`, `Shirt`, `Skirt`, `Sock`, `Trousers`, `Underwear`) in `@automovie/archetypes` with its garments skill, and `AutoMovieRenderSurface` in `@automovie/render`. -->

Dress people under the model guide's garment instructions, or [write a garment](../../3d-modeling/archetypes.md#write-a-model) when none fits. Give action-critical loose cloth or hair the simplest [physical response](../../motion/passage.md#physical-response) that shows it, and report any effect the representation cannot supply.

## Set dressing

Keep walkable surfaces, openings and handholds where staging expects them. Replay affected reveals and cuts in delivery cameras to confirm no foreground piece, reflection or shadow hides or prematurely exposes a cue.

## Light

<!-- @reference `IAutoMovieLightBase.castShadow`, `IAutoMovieLightShadow`, `IAutoMovieFilmShading`, `IAutoMovieIrradianceProbe` and `IAutoMovieMedium` in `@automovie/interface`. -->

Motivate key light from the set, staging a light whenever a [flame or screen](../../development/entities.md#flames-screens-and-lettering) must cast direct light; source environment maps under [asset sources](../../3d-modeling/sources.md). Light one representative shot first, match neighbors in cut order and adjust competing contrast before overall exposure, comparing [clay and beauty](../../visual-debugging/capture.md#conditions) from one camera to diagnose losses.

For missing shadows, verify `environment.shadows.enabled`, `castShadow` on directional, point or spot lights and shadow bounds around the caster.

Set `shading.occlusion` with a radius at the gap's scale when indirect light washes out contacts. For diffuse bounce, put static geometry and lights on the probes' layer, exclude moving actors, place probes in lit open space, bump the revision on changes and check for leaks or halos.

Add a medium to the scene's `media` when haze, smoke or steam should catch light or attenuate depth, checking through the camera move what it obscures.
