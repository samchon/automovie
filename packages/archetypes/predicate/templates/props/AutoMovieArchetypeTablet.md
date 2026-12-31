# src/templates/props/AutoMovieArchetypeTablet.ts#AutoMovieArchetypeTablet.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/tablet/device-forms/declareTabletPart.ts#declareTabletPart`, passing `params`, `MODELS`, and `{ ...BUILD, ...params.build }`. The public template and its reachable helper closure under `src/internal/templates/tablet/` import only `@automovie/interface`, public primitives (`AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeSketch`), public templates (`AutoMovieArchetypePhone`, `AutoMovieArchetypeShell`), and own helpers. `declareTabletPart` calls `deviceCase` (wrapping `catalogueSizing` over `HANDHELD_DEVICE_UNITS` and `MODELS`), declares the slabbed `shell` and `glass`, drawn `display` and `lensGlass`, sliding `topKey` (`topButton`), and `grip`/`face`/`lens`/`topButtonPush` sites via `declareObjectPart`, and wraps the assembly directly with `AutoMovieArchetypePart.assemble`, `AutoMovieArchetypePart.use`, and `forwarded` to bind the `tablet` model choice. All offsets and dimensions remain symbolic (`scaled`, `sum`, `difference`). Geometry, draw model selection, mass allocation, top-button travel, and findings belong to the compiler, geometry, kinematics, and physics owners without local solving or stores.

- satisfied: true
