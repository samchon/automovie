# src/templates/props/AutoMovieArchetypeFeedingBottle.ts#AutoMovieArchetypeFeedingBottle.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates to `src/internal/templates/feeding-bottle/container-parts/declareFeedingBottlePart.ts#declareFeedingBottlePart`, passing `params` and `REFERENCE`. The public template and its reachable helper closure under `src/internal/templates/feeding-bottle/` import only `@automovie/interface`, public primitives (`AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`), public template `AutoMovieArchetypeShell`, and own helpers. `declareFeedingBottlePart` reads `FEEDING_BOTTLE_BUILD` and `ownSizes`, builds the barrel cavity and `rest`/`inside` sites with `roundVessel`, assigns the `turnedForm` high-detail profile to `body`, declares the hollow rubber `nipple` with `turnedPiece` (using `size.teatMass` and `ROUND_DRESSES.easedRing`), adds `grip` (`bodyGrip`) and `teat` contact sites, and emits the assembly via `declareObjectPart`. All radial and axial relations remain symbolic `AutoMovieArchetypeMeasure` expressions (`scaled`, `difference`), and authored parameters pass unchanged. Geometry, mass allocation, contact bounds, detail meshing, and findings are evaluated by the compiler, geometry, and physics owners without local solving, tolerances, repairs, or stores.

- satisfied: true
