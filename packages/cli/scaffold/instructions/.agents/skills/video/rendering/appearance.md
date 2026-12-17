# Direct film appearance

## Detail at the point of use

<!-- @reference [EL4CTEO's Blender asset QA](https://github.com/EL4CTEO/blender-skills/blob/e21818b3bc3a27aba73f516722ddc95d82f18854/skills/blender-asset-qa/SKILL.md) checks assets against their intended use. -->

Choose forms for the [approved look](../../production/project-context.md#overview-and-look) at the nearest required view. If it needs [detail](../../development/entities.md#detail), [build, source or generate it](../../3d-modeling/SKILL.md).

Verify the look in the decisive passage before detailing the rest. Finish [materials](../../3d-modeling/materials.md) under scene lighting and check that the production loads each required map.

## Moving parts

<!-- @reference `AutoMovieHumanParametricShape` in `@automovie/human` binds edits to a fixed master. `IAutoMovieModel.imported` in `@automovie/interface` and `AutoMovieRenderImportedModel.create` in `@automovie/render` distinguish imported appearance from proxy controls and native parts. `AutoMovieArchetypeShirt`, `AutoMovieArchetypeSkirt`, `AutoMovieArchetypeTrousers` and `AutoMovieArchetypeUnderwear` in `@automovie/archetypes`, with the garment steps in its README, `AutoMovieMotionGarmentPose` in `@automovie/motions` and `AutoMovieRenderGarment` in `@automovie/render` fit, admit and draw clothing. -->

Keep the accepted skeleton and proportions. Use Human detail or [bind](../../3d-modeling/rigging.md#binding) the new skin to the commissioned controls. Check fit and deformation at the poses the film uses.

For a fixed Human skin with editable native fields, pass the master's shape provider to `AutoMovieHumanParametricShape.prepare(input, provider)`. Reuse that provider for `extractSkeleton(fields, reference, provider)`. Supply the matching neutral reference for eye and ear placement. After an edit, recheck the grip, gaze and foot contacts on the deformed skin.

Measure imported models and locate affordances on their registered proxy. Imported appearance supplies no native part handles. Use a supported attachment or native part for a moving panel or wheel. Play its drive channel to verify pivot and contact.

Dress a person with the garment steps in the installed `@automovie/archetypes` README. When no installed garment fits the costume, [write one](../../3d-modeling/custom-models.md). Draw each garment only through the intervals its garment pose admits. Prepare a supported motion or [simulated response](../../motion/passage.md#physical-response) for loose cloth or hair the action depends on. Play through its contact, release and cuts. Report any required effect the representation cannot provide.

## Set dressing

<!-- @reference [Blender Studio lighting](https://studio.blender.org/tools/pipeline-overview/shot-production/lighting) adds shot dressing over linked animation. [Blender Agent Studio's scene guide](https://github.com/ifBars/blender-agent-studio/blob/18330d1556e43278c125a22c6496e7e841d980d8/plugins/blender-agent-studio/skills/blender-modeling-workflow/references/whole-scene-workflow.md) checks circulation and contact in context. -->

Align walkable surfaces, openings and handholds with staging. Replay affected reveals and cuts in delivery cameras. Check whether foreground pieces, reflections or shadows expose or hide a cue. Correct changed supports or paths and replay the action.
