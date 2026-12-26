# Entity work

Build from the [subject record](../story/settings.md#canon-records), [project context](../production/project-context.md) and [installed SDK](sdk.md). Standalone assets define their views and controls without a screenplay.

## Coarse first

Verify movement, timing and framing on solid-colored coarse forms. Stage every subject a direct render must show; for generated films, describe unstaged subjects in the diffusion prompt.

### Performers

<!-- @reference Installed Human declarations and polygon figure rendering in @automovie/render. -->

Declare each performer's body and rig once for both coarse and detailed options; use an [archetype](../3d-modeling/archetypes.md) for animals or machines.

For people, declare body parameters and draw a polygon man with `AutoMovieRenderHumanPolygon.createFigure` from `@automovie/render` unless commissioned otherwise. Its cartoon face shows facing and gaze. Reserve `AutoMovieRenderHumanPolygon.build` for faceless silhouettes or custom faces.

Keep clothing, tack, modeled faces, skin and unrecorded build changes out of the coarse body. Fit [garments and other coverings](../3d-modeling/archetypes.md#combine-coverings) separately. Fit rigid worn or held objects under [rigging](../3d-modeling/rigging.md#attachments).

## Atmosphere, effects and cloth

<!-- @reference Installed stage, effect, water and wind declarations in @automovie/interface and motion and model package guides. -->

Declare how an effect looks, not what causes it, using installed declarations for fog, haze, waves, pinned cloth, flags, sails and fracture, naming the visible surface, attachment or break.

Stage smoke, dust, mist and spray as effect recipes in effect zones switched on per shot by effect cues, using ballistic motion for falling or thrown particles (rain, snow, sparks, debris). Never update an effect mesh in playback.

For pools, basins or channels, declare the fluid domain and binding feature, keeping it `static` unless water moves in shot, and include the shot's material library when a feature names a material. Share one shot wind and gust seed across adjoining shots for foliage and matching wind direction for cloth. Compose compound events (such as explosions) from these parts plus a flame cue and practical light.

## Flames, screens and lettering

<!-- @reference Flame cues, surface graphics, affordances and font sources in @automovie/interface. -->

Author a flame cue at each lit candle, lantern, torch, lighter or fire ring's flame frame, bound to its practical light.

Put pictures and text on a prop's `screen` or `face` surface with `IAutoMovieSurfaceGraphicTrack`, using a feed layer for staged camera views and only font sources listed on the shot under [media records](../production/media-records.md#fonts-and-stills).

## Detail

Choose detail sources and levels per part from required views, contacts and controls as an option preserving identity, dimensions, pivots, attachments, contacts and controls. Finish surfaces under [materials](../3d-modeling/parts.md#materials) using [asset sources](../3d-modeling/sources.md) for missing textures; for generation, keep appearance beyond coarse forms in canon references and the [shared description](../video/diffusion/prompts.md#shared-description).

Author motion, accept catalog cases and review passages on coarse forms, then compare coarse and detailed options on the same passages for proportion, pivots, contacts, deformation, visibility, timing and silhouette.

## Inspection

Inspect and fix each entity in [correction rounds](../visual-debugging/correction-rounds.md) against its cited facts across required states, cameras, neighbors and motion (or commissioned asset/catalog views and controls).
