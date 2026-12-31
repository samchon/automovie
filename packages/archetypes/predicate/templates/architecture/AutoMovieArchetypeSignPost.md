# src/templates/architecture/AutoMovieArchetypeSignPost.ts#AutoMovieArchetypeSignPost.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSignPost.part` delegates once to `src/internal/templates/sign-post/declareSignPostPart.ts#declareSignPostPart`. The public module and its helper import only `@automovie/interface`, public primitives (`AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeUnits`, `AutoMovieArchetypeFinish`) and `AutoMovieArchetypeSignPost` itself, without cycles or other builders' internals.

The helper selects published MUTCD road-class figures or specimen measures, builds the square post box and extruded sign blank (regular octagon arc when `outline` is omitted, or caller polygon scaled by `head`), attaches turned post and eased sign drawings, and exposes `face` pad and `post` ledge sites via `AutoMovieArchetypeContact.of`. Outline spans and all derived offsets are symbolic `AutoMovieArchetypeMeasure` expressions (`least`, `greatest`, `product`, `sum`, `difference`). `draw` passes authored numeric values unchanged with `units`, published `BANDS` and positive `limits`. The compiler and Geometry evaluate expressions, extrusion outlines, bands, solids, sites, mass allocation and findings. No local calculation, repair, random draw or store exists. Static tables live in `src/internal/templates/sign-post/SIGN_POST_CONSTANTS.ts` (single exported object, imported with `import type` for the public namespace so no runtime import cycle exists).

- satisfied: true
