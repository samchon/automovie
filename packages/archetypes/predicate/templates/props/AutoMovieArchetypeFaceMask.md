# src/templates/props/AutoMovieArchetypeFaceMask.ts#AutoMovieArchetypeFaceMask.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeFaceMask.part` delegates directly to `declareFaceMaskPart` in `src/internal/templates/face-mask/face-mask/declareFaceMaskPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/face-mask/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareFaceMaskPart` selects `kind` (default `"pleatedSurgical"`), `form` (`params.form ?? FACE_MASK_FORMS[kind]`), `build` (`FACE_MASK_BUILD` merged with `params.build`), and `colors`, resolving sizes via `ownSizes` (invalidating `reference.mass` when active structural fields change). For `cup` shells it emits a rotated dome; for `flat`/`seamed` shells it emits a multi-level loft using symbolic `MEASURE` nodes. Nose wire and (when `pleated`) three pleat seams are declared as `lines` routed through ray-projected ports on `shell`, keeping wire/pleat lines attached if the cloth moves. Optional `params.sheet` adds a sheet yield along `"x"` with pinned loop/nose-bridge corners; optional `params.elastic` adds cord yields and lower pins to `loopLeft` and `loopRight`. `sidesAlike` pairs left/right ear loops and upper/lower loop attachment sites, alongside `wear`, `topEdge`, `noseBridge`, and `chinEdge`. `withDraw` binds `FACE_MASK_DRAW` (including `limits.mass` `"A weighed mask."` and `depth - thickness >= 0`) over all `size` bindings, adding `maskLoopSpread` laws for `cup` shells and `wireRise`/`wireDepth` projection laws when `cup` also has `sheet`.

The Model Compiler and geometry/physics engines evaluate shell meshes, ray projections, seam lines, cord/sheet yields, mass allocation, and draw laws; no local solving, tolerances, hidden repairs, or stores run here. Inactive pleated/cup/sheet/elastic branches are omitted.

- satisfied: true
