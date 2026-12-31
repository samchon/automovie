# src/templates/props/AutoMovieArchetypeDiveMask.ts#AutoMovieArchetypeDiveMask.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeDiveMask.part` delegates directly to `declareDiveMaskPart` in `src/internal/templates/dive-mask/wearable-geometry/declareDiveMaskPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/dive-mask/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareDiveMaskPart` resolves `params` via `ownSizes` and merges `DIVE_MASK_COLORS`. Using symbolic `MEASURE` expressions over `quantity(...)` draw dimensions, it emits `lens`, four skirt frame boxes (`skirt-top`, `skirt-bottom`, `skirt-left`, `skirt-right`), and an elliptical arc path `strap` dressed with `FITTING_DETAILS.diveMask`. When `params.matter` is supplied, `strap` carries `{ type: "cord", matter: params.matter }` and pins `rightStrapMount`; otherwise it remains rigid. Rig symmetry `sidesAlike` pairs `leftStrapMount` and `rightStrapMount`, alongside `wear` and `nose` sites. `withDraw` binds `DIVE_MASK_DRAW` and the non-`mass` size bindings.

Geometry, path strap meshing, cord yield, symmetry, mass allocation, and draw constraint findings are evaluated by the Model Compiler and geometry/physics engines; no local calculation, tolerance, hidden repair, or store exists here.

- satisfied: true
