# Entity work

Use the [subject record](../story/document-layout.md#canon-records) in settings or the brief, or in `docs/instructions/` when neither exists. Build from that record, [project context](../production/project-context.md) and the [installed SDK](sdk.md). A standalone asset defines its views and controls without a screenplay.

## Coarse first

Use [coarse forms](../3d-modeling/coarse-forms.md) to check movement, timing and framing. Distinguish subjects with solid colors.

### People

<!-- @reference `AutoMovieHumanCanonicalBody` in `@automovie/human`, `AutoMovieRenderHumanPolygon.createFigure` and `AutoMovieRenderHumanPolygon.build` in `@automovie/render`. -->

Prepare each person with `AutoMovieHumanCanonicalBody.prepare` from `@automovie/human`. Unless commissioned otherwise, draw a polygon man with `AutoMovieRenderHumanPolygon.createFigure` from `@automovie/render`. Its cartoon face shows facing and gaze. Reserve `build` for a faceless silhouette or a custom face.

Omit clothing, modeled faces, skin and unrecorded changes of build from the coarse body. Fit worn and held [objects](#objects) under [rigging](../3d-modeling/rigging.md#binding).

### Objects

<!-- @reference `AutoMovieArchetypeBox.create` in `@automovie/archetypes` and `AutoMovieMotionHumanObject.prop` in `@automovie/motions`. -->

Find a matching model in `@automovie/archetypes` first. Check dimensions, moving parts and affordances (named sites where actions meet the model). Supply the subject's facts and any supported seed. Build a custom coarse form only when no model fits. Include the affordances, mass and articulations its actions need.

Pass the model's actual sites to the action. Use the installed motion for each animal, vehicle or fixture even when its form is custom.

## Atmosphere, effects and cloth

<!-- @reference `IAutoMovieStage`, `IAutoMovieEffectRecipe`, `IAutoMovieWorldEffectZone`, `IAutoMovieShotEffectCue`, `IAutoMovieFluidDomain`, `IAutoMovieWaterFeature` and `IAutoMovieWind` in `@automovie/interface`; `AutoMovieCoreEffect.materializeCompiledEffects` and `AutoMovieCoreFluid.validateWaterFeatures` in `@automovie/core`; `IAutoMovieRenderFilmProduction.shotEffects` in `@automovie/render`; `AutoMovieMotionWave`, `AutoMovieMotionCloth`, `AutoMovieMotionSail`, `AutoMovieMotionProp.vegetationPose`, `AutoMovieMotionProp.vegetationSiblingPose` and `AutoMovieMotionProp.flutterInWind` in `@automovie/motions`; `AutoMovieArchetypeFracture` in `@automovie/archetypes`. -->

Set fog or haze on the stage.

Stage smoke, dust, mist and spray as effect recipes placed in effect zones and switched on per shot by effect cues. Materialize each shot's effects with `AutoMovieCoreEffect.materializeCompiledEffects` and declare them under the shot's id in the film's `shotEffects`. The host builds, samples and hides them, so the film adds no effect mesh and updates none in `seek`. Approximate falling or thrown particles, such as rain, snow, sparks or debris, with a recipe's ballistic motion.

Fill a building's pool, basin or channel with simulated water as a fluid domain and a water feature that binds it to the space it fills. Admit them with `AutoMovieCoreFluid.validateWaterFeatures` and declare both in the same shot's `shotEffects`, with the shot's material library when a feature names a material.

Move a water surface with `AutoMovieMotionWave`. Hang a pinned cloth, flag or sail with `AutoMovieMotionCloth` or `AutoMovieMotionSail`. Break an object into pieces with `AutoMovieArchetypeFracture`.

Bend a plant's branches, stalks or grass in the shot's wind with `AutoMovieMotionProp.vegetationPose`, or `AutoMovieMotionProp.vegetationSiblingPose` for several branches of one plant. Drop a leaf, card or sheet of paper through the same wind with `AutoMovieMotionProp.flutterInWind`. Give each shot one `IAutoMovieWind`, and reuse its gust seed in adjoining shots so the gusts continue across the cut.

Compose a compound event, such as an explosion, from these parts and a flame cue with its practical light.

## Flames, screens and lettering

<!-- @reference `IAutoMovieFlameCue`, `IAutoMovieSurfaceGraphicTrack`, `IAutoMovieSurfaceGraphic`, `IAutoMovieSurfaceGraphicLayer`, `IAutoMovieAffordance` and `IAutoMovieFontSource` in `@automovie/interface`. -->

Author a flame cue on the shot at the flame frame of each lit candle, lantern, torch, lighter or fire ring. Bind it to the practical light that flame motivates.

Put pictures and text on a prop's `screen` or `face` surface with a surface-graphics track. Show another staged camera's view with a feed layer. `IAutoMovieSurfaceGraphicTrack`, `IAutoMovieSurfaceGraphic` and the surface's `IAutoMovieAffordance` set each field, its units and its refusals.

Letter only from a font source the shot lists, recorded under [media records](../production/media-records.md#fonts-and-stills). For raised letters, such as channel letters over a storefront, decode the font in production code and build the lettering mesh as a set piece.

## Detail

For generation, keep appearance beyond the coarse form in canon references and the [shared prompt](../video/diffusion/prompts.md#shared-description). Use images as motion references. A direct finish may use installed material textures and surface graphics.

Build commissioned detail as an option of the entity. Keep identity, dimensions, pivots, attachments, contacts and controls independent of it.

Author motion, accept catalog cases and review segments on coarse forms. For direct delivery, enable detail to the extent the adopted look requires it. Record the chosen representation in [project context](../production/project-context.md).

Compare both settings on the same segments for proportion, pivots, contacts, deformation, visibility, timing and silhouette.

## Inspection

Inspect the entity against its cited facts. For a scene, check its required states with the actual cameras, neighboring subjects and motion. For a standalone asset, test the commissioned views and controls. For an entity checked in a separate catalog case, use the case's declared views, motion and conditions.
