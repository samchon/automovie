# Direct film appearance

## Detail at the point of use

<!-- @reference [EL4CTEO's Blender asset QA](https://github.com/EL4CTEO/blender-skills/blob/e21818b3bc3a27aba73f516722ddc95d82f18854/skills/blender-asset-qa/SKILL.md) checks assets against their intended use. -->

Choose forms for the [approved look](../../production/project-context.md#overview-and-look) and their nearest required views. Use a [detail option](../../development/entities.md#detail) when the view needs more detail. Build or source it through [3D modeling](../../3d-modeling/SKILL.md#commissioned-detail).

Compare form and look in the decisive passage before detailing the rest. Finish the [materials](../../3d-modeling/materials.md) under the scene's actual lighting. Check that the production loads the maps the shot uses.

## Moving parts

<!-- @reference `IAutoMovieModel.imported` in `@automovie/interface` and `AutoMovieRenderImportedModel.create` in `@automovie/render` distinguish imported appearance from proxy controls and native parts. -->

Keep the accepted skeleton and proportions. Use Human detail or [bind](../../3d-modeling/rigging.md#binding) the new skin to the commissioned controls. Check fit and deformation at the poses the film uses.

An imported appearance uses its registered proxy for measurements and affordances. It supplies no native part handles. Place a moving panel or wheel on a supported attachment or build it as a native part. Play its drive channel and verify the pivot and contact.

Attach fitted garments to the body. Prepare a supported motion or [simulated response](../../motion/physical-feedback.md#when-to-simulate) for loose cloth or hair the action depends on. Play through its contact, release and cuts. Report any required effect the representation cannot provide.

## Set dressing

<!-- @reference [Blender Studio lighting](https://studio.blender.org/tools/pipeline-overview/shot-production/lighting) adds shot dressing over linked animation. [Blender Agent Studio's scene guide](https://github.com/ifBars/blender-agent-studio/blob/18330d1556e43278c125a22c6496e7e841d980d8/plugins/blender-agent-studio/skills/blender-modeling-workflow/references/whole-scene-workflow.md) checks circulation and contact in context. -->

Keep walkable surfaces, openings and handholds aligned with the staged set. Replay affected reveals and cuts in their delivery cameras. Check whether foreground pieces, reflections or shadows give away or hide a cue. If dressing changes a support or path, correct the set and replay the affected action.
