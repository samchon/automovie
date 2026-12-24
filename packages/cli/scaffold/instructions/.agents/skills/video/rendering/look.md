# Direct film look

<!-- @reference [EL4CTEO's Blender asset QA](https://github.com/EL4CTEO/blender-skills/blob/e21818b3bc3a27aba73f516722ddc95d82f18854/skills/blender-asset-qa/SKILL.md) checks assets against their intended use. -->

Finish the scene after coarse-form [approval](../../development/entities.md#detail), and verify the look in the decisive passage before detailing the rest. Choose forms for the nearest required view, [build, source or generate](../../3d-modeling/SKILL.md) the detail it needs, and finish [materials](../../3d-modeling/construction.md#materials) under scene lighting.

## Moving parts

<!-- @reference `IAutoMovieModel.imported` in `@automovie/interface` and `AutoMovieRenderImportedModel.create` in `@automovie/render` distinguish imported appearance from proxy controls and native parts. -->

Keep the performer's accepted rig and proportions. Use the detail its model offers, such as Human detail for a person, or [bind](../../3d-modeling/rigging.md#binding) the new skin to the commissioned controls. After a change of skin or build, recheck the grips, gaze and support contacts on the deformed skin at the poses the film uses.

Measure imported models and locate affordances on their registered proxy. Imported appearance supplies no native part handles, so use a supported attachment or native part for a moving panel or wheel, and play its drive channel to verify pivot and contact.

## Clothing and hair

<!-- @reference `AutoMovieArchetypeShirt`, `AutoMovieArchetypeSkirt`, `AutoMovieArchetypeTrousers` and `AutoMovieArchetypeUnderwear` in `@automovie/archetypes`, with its garments skill, `AutoMovieMotionGarmentPose` in `@automovie/motions` and `AutoMovieRenderGarment` in `@automovie/render` fit, admit and draw clothing. -->

Dress a person under the garment instructions of the model guide, or [write a garment](../../3d-modeling/archetypes.md#write-a-model) when none fits the costume. Draw each garment only through the intervals its garment pose admits. Prepare a supported motion or [simulated response](../../motion/passage.md#physical-response) for loose cloth or hair the action depends on, and report any required effect the representation cannot provide.

## Set dressing

<!-- @reference [Blender Studio lighting](https://studio.blender.org/tools/pipeline-overview/shot-production/lighting) adds shot dressing over linked animation. [Blender Agent Studio's scene guide](https://github.com/ifBars/blender-agent-studio/blob/18330d1556e43278c125a22c6496e7e841d980d8/plugins/blender-agent-studio/skills/blender-modeling-workflow/references/whole-scene-workflow.md) checks circulation and contact in context. -->

Align walkable surfaces, openings and handholds with staging. Replay affected reveals and cuts in delivery cameras, and check whether foreground pieces, reflections or shadows expose or hide a cue.

## Light

<!-- @reference [Blender Studio lighting](https://studio.blender.org/tools/pipeline-overview/shot-production/lighting) starts from a key shot. [Scenario Blender lighting critique](https://github.com/scenario-labs/skills/blob/0a105d211a153584e697583b1f33d3562bcd6ab9/skills/dcc/blender/scenario-blender-lighting-rendering/references/critique.md) checks where the eye lands and how neighboring shots match. -->

Set key light from a [motivated source](../../motion/shot.md#frame-the-action), with motivated fill or edge light for figure separation. Stage a light if a [flame or screen](../../development/entities.md#flames-screens-and-lettering) must cast direct light. Find environment maps in [asset sources](../../3d-modeling/sources.md).

Light a representative shot first and match its neighbors in cut order, checking where the eye lands and how faces, materials and backgrounds read. Trace unclear losses by comparing [clay and beauty](../../visual-debugging/capture.md#conditions) from one camera. Adjust contrast for competing areas before overall exposure.

<!-- @reference `IAutoMovieLightBase.castShadow` and `IAutoMovieLightShadow` in `@automovie/interface` specify supported lights, the environment switch and shadow bounds. -->

For missing shadows, check `environment.shadows.enabled`, `castShadow` on a directional, point or spot light, and whether the caster lies within shadow bounds.

<!-- @reference `IAutoMovieFilmShading` and `IAutoMovieIrradianceProbe` in `@automovie/interface` define the occlusion, layer, revision and probe grid contracts. -->

Use `occlusion` in the film's `shading`, with a radius of the gap's scale, when indirect light leaves gaps or contacts too bright. For diffuse bounce, put static geometry and lights on the probes' layer, exclude actors so their motion is not baked, and place probes in lit space outside solids. Update the revision when included geometry, materials or lights change. Check surfaces for leaks and halos.

<!-- @reference `IAutoMovieMedium` in `@automovie/interface` fills the scene's air. -->

Use the scene's `medium` when haze should reveal a light or attenuate distant shapes, and check through the camera move what it hides and how blockers shape a shaft.
