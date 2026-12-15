# Materials

Keep [solid colors](../development/entities.md#coarse-first) on coarse forms. Finish surfaces on the commissioned detail option.

Use recorded and canon materials in the installed format. Obtain missing textures from [Sources](sources.md). Tag color textures as color and normal and roughness maps as data.

Match color, roughness and metalness to the look. For visible grain, weave or brushing, seed a `procedural` surface and align its `axis` with the grain, warp or brush direction. For laid patterns, set `piece` from the occurrence's sheet.

For a thin clear pane, use the material's documented thin-sheet transmission behavior. Verify transparency and reflection against the finished background and camera.

Use textures without painted joints where modeled tiles or boards already have gaps.

Add `wear` for visible chips or grime consistent with use.

Check fields in the material types' JSDoc. [Inspect](inspection.md#light-and-material) materials in beauty and form in clay.
