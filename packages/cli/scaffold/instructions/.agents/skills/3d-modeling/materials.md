# Materials

Give a commissioned detail option its surfaces. A coarse form keeps its [entity colors](../development/entities.md#coarse-first).

Use record and canon materials in the installed format, and get other textures from [Sources](sources.md). Tag each color texture as color and each normal or roughness map as data.

Use the surface color, roughness and metalness that serve the look. Add a seeded `procedural` surface when grain, weave or other detail should read. Set its `axis` along any grain, warp or brushing, and on a laid surface pattern set its `piece` from the occurrence's sheet.

For a thin clear pane, use the material's documented thin-sheet transmission behavior. Verify transparency and reflection against the finished background and camera.

Give a surface built from separate tiles or boards an image without painted joints, because the modeled gaps already draw them.

Add `wear` where the subject's use calls for chipping or grime that the camera can see.

The material types' JSDoc defines their fields. Judge materials in the beauty render and form in clay under [form inspection](inspection.md#light-and-material).
