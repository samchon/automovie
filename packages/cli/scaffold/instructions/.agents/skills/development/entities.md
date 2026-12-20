# Entity work

Use the [subject record](../story/document-layout.md#canon-records) in settings or the brief, or in `docs/instructions/` when neither exists. Build from that record, [project context](../production/project-context.md) and the [installed SDK](sdk.md). A standalone asset defines its views and controls without a screenplay.

## Coarse first

Use coarse forms to check movement, timing and framing. Distinguish subjects with solid colors.

Stage every subject a direct render must show. For a generated film, describe unstaged subjects in the diffusion prompt.

### People

<!-- @reference Installed Human declarations and polygon figure rendering in @automovie/render. -->

Declare each person's body parameters and use the compiler's skeleton for both coarse and detailed representations. Unless commissioned otherwise, draw a polygon man with `AutoMovieRenderHumanPolygon.createFigure` from `@automovie/render`. Its cartoon face shows facing and gaze. Reserve `build` for a faceless silhouette or a custom face.

Omit clothing, modeled faces, skin and unrecorded changes of build from the coarse body. Fit worn and held [objects](#objects) under [rigging](../3d-modeling/rigging.md#binding).

### Objects

Choose an [archetype](../3d-modeling/archetypes.md) for each staged object, animal or vehicle.

## Atmosphere, effects and cloth

<!-- @reference Installed stage, effect, water and wind declarations in @automovie/interface and motion and model package guides. -->

Set fog or haze on the stage.

Stage smoke, dust, mist and spray as effect recipes placed in effect zones and switched on per shot by effect cues. Request ballistic motion for falling or thrown particles such as rain, snow, sparks or debris. Let the compiler resolve and sample the effects. Never update an effect mesh in production playback.

For a pool, basin or channel, declare the fluid domain and the feature that binds it to the space it fills. Include the shot's material library when a feature names a material. Check the compiler's admission result.

Use the installed declarations for waves, pinned cloth, flags, sails and fracture. Identify the surface, attachment or break the audience must see.

Give branches, stalks, grass and falling leaves the same shot wind. Preserve the gust seed across adjoining shots and check continuity at the cut.

Compose a compound event, such as an explosion, from these parts and a flame cue with its practical light.

## Flames, screens and lettering

<!-- @reference Flame cues, surface graphics, affordances and font sources in @automovie/interface. -->

Author a flame cue on the shot at the flame frame of each lit candle, lantern, torch, lighter or fire ring. Bind it to the practical light that flame motivates.

Put pictures and text on a prop's `screen` or `face` surface with a surface-graphics track. Show another staged camera's view with a feed layer. `IAutoMovieSurfaceGraphicTrack`, `IAutoMovieSurfaceGraphic` and the surface's `IAutoMovieAffordance` set each field, its units and its refusals.

Letter only from a font source the shot lists, recorded under [media records](../production/media-records.md#fonts-and-stills). For raised letters, such as channel letters over a storefront, supply the font and text to the installed SDK and request the lettering as a set piece.

## Detail

For generation, keep appearance beyond the coarse form in canon references and the [shared prompt](../video/diffusion/prompts.md#shared-description). Use images as motion references. A direct finish may use installed material textures and surface graphics.

Choose the source and level of commissioned detail for each part from the required views, contacts and controls. Build it as an option of the entity. Keep identity, dimensions, pivots, attachments, contacts and controls independent of it.

Author motion, accept catalog cases and review segments on coarse forms. For direct delivery, enable detail to the extent the adopted look requires it. Record the chosen representation in [project context](../production/project-context.md).

Compare both settings on the same segments for proportion, pivots, contacts, deformation, visibility, timing and silhouette.

## Inspection

Inspect the entity against its cited facts. For a scene, check its required states with the actual cameras, neighboring subjects and motion. For a standalone asset, test the commissioned views and controls. For an entity checked in a separate catalog case, use the case's declared views, motion and conditions.
