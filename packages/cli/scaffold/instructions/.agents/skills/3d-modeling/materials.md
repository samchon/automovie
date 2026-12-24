# Materials

Keep [solid colors](../development/entities.md#coarse-first) on coarse forms. Finish surfaces on the commissioned detail option.

Use recorded and canon materials in the installed format. Obtain missing textures from [Sources](conditioning.md#sources). In a texture reference, set `colorSpace` to `srgb` for color textures and to `linear` for normal and roughness maps.

Match color, roughness and metalness to the look. For visible grain, weave or brushing, seed a `procedural` surface. Build its `pattern` with `AutoMovieGeometryProceduralPattern` from `@automovie/geometry`, with the `axis` along the grain, warp or brush direction, or write any other pattern from the same nodes.

For a thin clear pane, set `transmission` with zero `thickness`, which renders a thin wall. Verify transparency and reflection against the finished background and camera.

Use textures without painted joints where modeled tiles or boards already have gaps.

Add `wear` for visible chips or grime consistent with use.

Inspect materials under [capture conditions](../visual-debugging/capture.md#conditions).
