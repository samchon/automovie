# Direct film look

After [coarse staging](../../development/entities.md#detail) passes review, verify the look in the decisive passage before detailing the rest.

Choose forms for the nearest required view. [Source, generate or build](../../3d-modeling/SKILL.md) required detail and finish [materials](../../3d-modeling/parts.md#materials) under scene light.

## Moving parts

Keep each performer's accepted rig and proportions. Use the model's detail option (such as Human detail) or [bind](../../3d-modeling/rigging.md#binding) a new skin to commissioned controls. After changing skin or build, recheck grips, gaze and support contacts on the deformed skin across film poses.

Give adopted models contact surfaces and moving nodes under [import](../../3d-modeling/conditioning.md#import), and exercise every moving part to check pivots and contacts.

## Clothing and hair

<!-- @reference Published garments skill and AutoMovieArchetypeDressing.draft in @automovie/archetypes. -->

[Combine clothing and other coverings](../../3d-modeling/archetypes.md#combine-coverings) for each change of costume. Give loose cloth or hair the simplest [physical response](../../motion/passage.md#physical-response) that shows the action. Report any effect the representation cannot supply.

## Set dressing

Keep walkable surfaces, openings and handholds where staging expects them. Replay affected reveals and cuts in delivery cameras to confirm no foreground piece, reflection or shadow hides or prematurely exposes a cue.

## Light

<!-- @reference `IAutoMovieLightBase.castShadow`, `IAutoMovieLightShadow`, `IAutoMovieFilmShading`, `IAutoMovieIrradianceProbe` and `IAutoMovieMedium` in `@automovie/interface`. -->

Motivate key light from the set. Stage a light whenever a [flame or screen](../../development/entities.md#flames-screens-and-lettering) must cast direct light. Follow [asset sources](../../3d-modeling/sources.md) for environment maps.

Light one representative shot first. Match neighbors in cut order. Adjust competing contrast before overall exposure. Diagnose losses by comparing [clay and beauty](../../visual-debugging/capture.md#conditions) from one camera.

For missing shadows, verify `environment.shadows.enabled`, `castShadow` on directional, point or spot lights and shadow bounds around the caster.

Set `shading.occlusion` with a radius at the gap's scale when indirect light obscures contacts.

For diffuse bounce, put static geometry and lights on the probes' layer. Exclude moving actors. Place probes in lit open space. Increment the revision on changes and check for leaks or halos.

Add a medium to the scene's `media` when haze, smoke or steam should catch light or attenuate depth. Check what it obscures throughout the camera move.
