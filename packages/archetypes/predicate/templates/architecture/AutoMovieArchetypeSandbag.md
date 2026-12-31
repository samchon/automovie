# src/templates/architecture/AutoMovieArchetypeSandbag.ts#AutoMovieArchetypeSandbag.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSandbag.part` delegates once to `src/internal/templates/sandbag/declareSandbagPart.ts#declareSandbagPart`. The public module and its helper import only `@automovie/interface`, public primitives (`AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeUnits`, `AutoMovieArchetypeSketch`) and `AutoMovieArchetypeSandbag` itself, without cycles or other builders' internals.

The helper declares the chamfered loft profile symbolically via `AutoMovieArchetypeMeasure`, exposing `top` pad and `edge`/`leftEnd`/`rightEnd` edge sites with `mirrorSides` symmetry across `x`. Without `sag`, it emits a rigid loft leaf with `AutoMovieArchetypeSketch.padded` high-detail drawing; with `sag`, it emits a three-section loft leaf with `form` (`follows: { solid: true, ports: true, mass: "kept" }`), a `sandbagSag` channel, a `sagToBend` table coupling and a wrapper forwarding `sandbagSag` while keeping `bend` internal. `draw` passes authored numeric values unchanged with `units`, published `BANDS`, `limits`, stack-derived `laws` and the two chamfer constraints. The compiler and Geometry evaluate expressions, form interpolation, couplings, constraints, solids, sites, mass allocation and findings. No local calculation, repair, random draw or store exists. Static tables live in `src/internal/templates/sandbag/SANDBAG_CONSTANTS.ts` (single exported object, imported with `import type` for the public namespace so no runtime import cycle exists).

- satisfied: true
