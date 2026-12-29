# Entity work

Build from the [subject record](../story/settings.md#canon-records), [project context](../production/project-context.md) and [installed SDK](sdk.md). Standalone assets define their views and controls without a screenplay.

## Coarse first

Verify movement, timing and framing on solid-colored coarse forms. Stage every subject a direct render must show. For generated films, describe unstaged subjects in the diffusion prompt.

### Performers

<!-- @reference Installed Human declarations, IAutoMovieCompilerModel.product and IAutoMovieHumanPolygonLook in @automovie/interface. -->

Declare each performer's body and rig once for both coarse and detailed options. Use an [archetype](../3d-modeling/archetypes.md) for animals or machines.

For people, declare body parameters and request the polygon man with `compiler.model.product(person, { type: "polygon", face: true })` unless commissioned otherwise. Draw and pose it like any other model.

The cartoon face shows head direction and gaze. Omit `face` for faceless silhouettes or custom faces.

Keep clothing, tack, modeled faces, skin and unrecorded build changes out of the coarse body. Fit [garments and other coverings](../3d-modeling/archetypes.md#combine-coverings) separately. Follow [rigging](../3d-modeling/rigging.md#attachments) for rigid worn or held objects.

## Atmosphere, effects and cloth

<!-- @reference Installed stage, effect, water and wind declarations in @automovie/interface and motion and model package guides. -->

Declare only the visible effect. For fog, haze, waves, pinned cloth, flags, sails and fracture, name the visible surface, attachment or break in installed declarations.

Stage smoke, dust, mist and spray as recipes in effect zones. Activate zones per shot with effect cues. Use ballistic motion for falling or thrown particles (rain, snow, sparks, debris). Never update an effect mesh in playback.

For pools, basins and channels, declare the fluid domain and binding feature. Keep the feature `static` unless water moves in shot. Include the shot's material library when a feature names a material.

Across adjoining shots, share one shot wind and gust seed for foliage and match wind direction for cloth. Combine these effects with a flame cue and practical light for events such as explosions.

## Flames, screens and lettering

<!-- @reference Flame cues, surface graphics, affordances and font sources in @automovie/interface. -->

Author a flame cue at each lit candle, lantern, torch, lighter or fire ring's flame frame, bound to its practical light.

Put pictures and text on a prop's `screen` or `face` surface with `IAutoMovieSurfaceGraphicTrack`, using a feed layer for staged camera views. Use only font sources the shot lists under [media records](../production/media-records.md#fonts-and-stills).

## Detail

Choose each part's detail source and level by required views, contacts and controls. Preserve identity, dimensions, pivots, attachments, contacts and controls.

Finish surfaces under [materials](../3d-modeling/parts.md#materials). Find missing textures in [asset sources](../3d-modeling/sources.md). For generation, specify appearance beyond coarse forms in canon references and the [shared description](../video/diffusion/prompts.md#shared-description).

Author motion, accept catalog cases and review passages on coarse forms. Then compare coarse and detailed options on the same passages for proportion, pivots, contacts, deformation, visibility, timing and silhouette.

## Inspection

In [correction rounds](../visual-debugging/correction-rounds.md), inspect and correct each entity against its cited facts across required states, cameras, neighbors and motion. For assets or catalog cases, use the commissioned views and controls.
