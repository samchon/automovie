# Direct film look

Finish the scene after coarse-form [approval](../../development/entities.md#detail), and verify the look in the decisive passage before detailing the rest. Choose forms for the nearest required view, [source, generate or build](../../3d-modeling/SKILL.md) the detail it needs, and finish [materials](../../3d-modeling/parts.md#materials) under scene lighting.

## Moving parts

Keep the performer's accepted rig and proportions. Use the detail its model offers, such as Human detail for a person, or [bind](../../3d-modeling/rigging.md#binding) the new skin to the commissioned controls. After a change of skin or build, recheck the grips, gaze and support contacts on the deformed skin at the poses the film uses.

Give an adopted model its contact surfaces and moving nodes under [import](../../3d-modeling/conditioning.md#import), and play each moving part to check its pivot and contact.

## Clothing and hair

<!-- @reference `AutoMovieArchetypeShirt`, `AutoMovieArchetypeSkirt`, `AutoMovieArchetypeTrousers` and `AutoMovieArchetypeUnderwear` in `@automovie/archetypes`, with its garments skill, `AutoMovieMotionGarmentPose` in `@automovie/motions` and `AutoMovieRenderGarment` in `@automovie/render` fit, admit and draw clothing. -->

Dress a person under the garment instructions of the model guide, or [write a garment](../../3d-modeling/archetypes.md#write-a-model) when none fits the costume. Draw each garment only through the intervals its garment pose admits. Prepare a supported motion or [simulated response](../../motion/passage.md#physical-response) for loose cloth or hair the action depends on, and report any required effect the representation cannot provide.

## Set dressing

Keep walkable surfaces, openings and handholds where the staging uses them. Replay affected reveals and cuts in delivery cameras, and check whether a foreground piece, reflection or shadow exposes or hides a cue.

## Light

Take key light from a source the set explains. Stage a light if a [flame or screen](../../development/entities.md#flames-screens-and-lettering) must cast direct light. Find environment maps in [asset sources](../../3d-modeling/sources.md). Light a representative shot first and match its neighbors in cut order, checking where a viewer looks first and how faces, materials and backgrounds read. Trace unclear losses by comparing [clay and beauty](../../visual-debugging/capture.md#conditions) from one camera. Adjust contrast for competing areas before overall exposure.

<!-- @reference `IAutoMovieLightBase.castShadow` and `IAutoMovieLightShadow` in `@automovie/interface` specify supported lights, the environment switch and shadow bounds. -->

For missing shadows, check `environment.shadows.enabled`, `castShadow` on a directional, point or spot light, and whether the caster lies within shadow bounds.

<!-- @reference `IAutoMovieFilmShading` and `IAutoMovieIrradianceProbe` in `@automovie/interface` define the occlusion, layer, revision and probe grid contracts. -->

Use `occlusion` in the film's `shading`, with a radius of the gap's scale, when indirect light leaves gaps or contacts too bright. For diffuse bounce, put static geometry and lights on the probes' layer, exclude actors so their motion is not baked, and place probes in lit space outside solids. Update the revision when included geometry, materials or lights change. Check surfaces for leaks and halos.

<!-- @reference `IAutoMovieMedium` in `@automovie/interface` fills the scene's air. -->

Use the scene's `medium` when haze should reveal a light or attenuate distant shapes, and check through the camera move what it hides.
