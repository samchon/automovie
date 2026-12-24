# Entity work

Build from the [subject record](../story/settings.md#canon-records), [project context](../production/project-context.md) and the [installed SDK](sdk.md). A standalone asset defines its views and controls without a screenplay.

## Coarse first

Check movement, timing and framing on coarse forms, distinguishing subjects by solid colors. Stage every subject a direct render must show. For a generated film, describe unstaged subjects in the diffusion prompt.

### Performers

<!-- @reference Installed Human declarations and polygon figure rendering in @automovie/render. -->

Declare each performer's body and rig once and use them for both coarse and detailed representations. Choose an [archetype](../3d-modeling/archetypes.md) for an animal or a machine.

For a person, declare the body parameters. Unless commissioned otherwise, draw a polygon man with `AutoMovieRenderHumanPolygon.createFigure` from `@automovie/render`. Its cartoon face shows facing and gaze. Reserve `build` for a faceless silhouette or a custom face.

Omit clothing, tack, modeled faces, skin and unrecorded changes of build from the coarse body. Fit worn and held [objects](../3d-modeling/archetypes.md) under [rigging](../3d-modeling/rigging.md#attachments).

## Atmosphere, effects and cloth

<!-- @reference Installed stage, effect, water and wind declarations in @automovie/interface and motion and model package guides. -->

Declare how an effect looks, not what causes it. Use the installed declarations for fog, haze, waves, pinned cloth, flags, sails and fracture. Identify the surface, attachment or break the audience must see.

Stage smoke, dust, mist and spray as effect recipes placed in effect zones and switched on per shot by effect cues. Give a recipe ballistic motion for falling or thrown particles such as rain, snow, sparks or debris. Never update an effect mesh in production playback.

For a pool, basin or channel, declare the fluid domain and the feature that binds it to the space it fills. Keep the feature `static` unless the shot shows its water move. Include the shot's material library when a feature names a material.

Give branches, stalks, grass and falling leaves the same shot wind, and keep its gust seed across adjoining shots. Give a cloth's own wind the same direction.

Compose a compound event, such as an explosion, from these parts and a flame cue with its practical light.

## Flames, screens and lettering

<!-- @reference Flame cues, surface graphics, affordances and font sources in @automovie/interface. -->

Author a flame cue on the shot at the flame frame of each lit candle, lantern, torch, lighter or fire ring. Bind it to the practical light that flame motivates.

Put pictures and text on a prop's `screen` or `face` surface with a surface-graphics track, `IAutoMovieSurfaceGraphicTrack`. Show another staged camera's view with a feed layer. Letter only from font sources the shot lists, recorded under [media records](../production/media-records.md#fonts-and-stills). Where the `font` of a text lacks letters, name further ones in its `fallbacks`, in the order to ask them.

## Detail

Choose the source and level of commissioned detail for each part from the required views, contacts and controls. Build it as an option of the entity that leaves identity, dimensions, pivots, attachments, contacts and controls unchanged. Finish surfaces on that option under [materials](../3d-modeling/parts.md#materials), and find missing textures in [asset sources](../3d-modeling/sources.md). For generation, keep appearance beyond the coarse form in canon references and the [shared description](../video/diffusion/prompts.md#shared-description).

Author motion, accept catalog cases and review passages on coarse forms. Compare the coarse and detailed settings on the same passages for proportion, pivots, contacts, deformation, visibility, timing and silhouette.

## Inspection

Inspect and correct the entity in [correction rounds](../visual-debugging/correction-rounds.md) against its cited facts, in its required states with the scene's cameras, neighbors and motion, or in the views and controls commissioned for an asset or declared for a catalog case.
