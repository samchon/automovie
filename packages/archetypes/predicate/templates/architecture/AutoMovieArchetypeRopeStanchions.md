# src/templates/architecture/AutoMovieArchetypeRopeStanchions.ts#AutoMovieArchetypeRopeStanchions.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeRopeStanchions.part` delegates once to `src/internal/templates/rope-stanchions/declareRopeStanchionsPart.ts#declareRopeStanchionsPart`. The public module and its helper import only `@automovie/interface`, public primitives (`AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeFinish`) and `AutoMovieArchetypeRopeStanchions` itself, without cycles or other builders' internals.

The helper names both base plate and post tubes with turned high-detail drawings, the straight rope tube or sagging parabolic rope `path` (only when `sag` is provided), the `leftPost`, `rightPost` and `rope` grip sites and `leftEnd`/`rightEnd` point sites, and one `mirrorSides` symmetry across `x`. All radii, spans, positions and curve control points are symbolic `AutoMovieArchetypeMeasure` expressions. `draw` passes authored numeric values unchanged with `units`, `limits`, the taut `gripLength` law when omitted, and linear constraints for grip span and ground clearance under sag. The compiler and Geometry evaluate expressions, path geometry, constraints, sites, mass allocation and findings. No local calculation, rounding, repair, random draw or store exists. Static tables live in `src/internal/templates/rope-stanchions/ROPE_STANCHIONS_CONSTANTS.ts` (single exported object, imported with `import type` for the public namespace so no runtime import cycle exists).

- satisfied: true
