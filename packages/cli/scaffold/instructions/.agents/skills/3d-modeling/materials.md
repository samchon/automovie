# Materials

Keep [solid colors](../development/entities.md#coarse-first) on coarse forms, and finish surfaces on the commissioned detail option. Match color, roughness and metalness to the look, and obtain missing textures from [Sources](sources.md).

- In a texture reference, set `colorSpace` to `srgb` for color textures and to `linear` for normal and roughness maps.
- For visible grain, weave or brushing, seed a `procedural` surface. Build its `pattern` with `AutoMovieGeometryProceduralPattern` from `@automovie/geometry`, with the `axis` along the grain, warp or brush direction, or from the same nodes.
- For a thin clear pane, set `transmission` with zero `thickness`. Verify transparency and reflection against the finished background and camera.
- Use textures without painted joints where modeled tiles or boards already have gaps.
- Add `wear` for visible chips or grime consistent with use.

Inspect materials under [capture conditions](../visual-debugging/capture.md#conditions).
