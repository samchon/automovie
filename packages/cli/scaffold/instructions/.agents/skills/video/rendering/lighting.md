# Direct film lighting

## Sources

<!-- @reference [Blender Studio lighting](https://studio.blender.org/tools/pipeline-overview/shot-production/lighting) starts from a key shot. [Scenario Blender lighting critique](https://github.com/scenario-labs/skills/blob/0a105d211a153584e697583b1f33d3562bcd6ab9/skills/dcc/blender/scenario-blender-lighting-rendering/references/critique.md) checks where the eye lands and how neighboring shots match. -->

Set key light from a [motivated source](../../motion/shot.md#frame-the-action). Add motivated fill or edge light for figure separation.

Stage a light if a [flame or screen](../../development/entities.md#flames-screens-and-lettering) must cast direct light. Source environment maps through [asset sources](../../3d-modeling/sources.md).

Light a representative shot first. Match its neighbors in cut order, checking where the eye lands and how faces, materials and backgrounds read. Motivate changes through action or look.

Trace unclear losses by comparing [clay and beauty](../../3d-modeling/inspection.md#light-and-material) from one camera. Adjust contrast for competing areas and check exposure for overall brightness.

## Shadows

<!-- @reference `IAutoMovieLightBase.castShadow` and `IAutoMovieLightShadow` in `@automovie/interface` specify supported lights, the environment switch and shadow bounds. -->

Use a shadow-casting directional, point or spot light for a shadow map. For missing shadows, check `environment.shadows.enabled`, `castShadow` and whether the caster lies within shadow bounds.

## Indirect light

<!-- @reference `IAutoMovieFilmShading` and `IAutoMovieIrradianceProbe` in `@automovie/interface` define the occlusion, layer, revision and probe grid contracts. -->

Use `occlusion` in the film's `shading` when indirect light leaves gaps or contacts too bright. Match its radius to the gap scale.

For diffuse bounce, put static geometry and lights on the probes' layer. Exclude actors so they receive bounce without baking their motion. Place probes in lit space outside solids. Update the revision when included geometry, materials or lights change. Check surfaces for leaks and halos.

## Visible atmosphere

<!-- @reference `IAutoMovieMedium` in `@automovie/interface` fills the scene's air. `collectMediumLights` in `@automovie/render` admits visible sources and their supported shadow maps. -->

Use the scene's `medium` when haze should reveal a light or attenuate distant shapes. In beauty, check what the medium hides, how blockers shape a shaft, and what remains visible through the camera move.
