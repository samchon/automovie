# src/templates/gym/AutoMovieArchetypeSleeve.ts#AutoMovieArchetypeSleeve.plate

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`plate` delegates once to `src/internal/templates/gym/gym-parts/declareSleevePlatePart.ts#declareSleevePlatePart`, which emits one `AutoMovieArchetypePart.leaf` for an authored round plate. The outer diameter, bore diameter, thickness, sleeve diameter, material, colour, weight, drawing, fit standard and clearance tuple pass unchanged; the helper derives only symbolic `MEASURE.times` expressions and `sleeveFit` records containing the authored spec, symbolic radius and clearance bounds for the compiler to check. The helper and its exclusive chain under `src/internal/templates/gym/` import only `@automovie/interface`, public primitives and private helpers in that directory; no legacy `models/` module is referenced. Geometry and the compiler evaluate the rod, sites and port fits and report findings. src/templates/gym/AutoMovieArchetypeSleeve.controls.test.ts, src/templates/gym/AutoMovieArchetypeSleeve.test.ts carries the authored plate and sleeve cases; these cases have not run here, and independent review and CI remain outstanding.

- satisfied: true

# src/templates/gym/AutoMovieArchetypeSleeve.ts#AutoMovieArchetypeSleeve.create

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`create` delegates once to `src/internal/templates/gym/gym-parts/declareSleevePart.ts#declareSleevePart`, which composes the bearing frame and sleeve leaf through public `AutoMovieArchetypePart` declarations. The authored length, diameter, collar width, mass, material, colour, drawing, fit standard, clearance tuple, spin range and ordered plate installations pass unchanged. Each authored plate key becomes its own group entry with a fixed `install/<key>` join and an explicit `next` port; a missing plate list produces no group. The `spin` hinge carries the authored range or `endless` for the compiler to solve; no clearance, plate fit or spin travel is evaluated or repaired locally. Its helpers import only `@automovie/interface`, public primitives, own helpers under `src/internal/templates/gym/` and the public template types without runtime cycles. Geometry, the compiler and physics own fit checks, joint admission and mass allocation. src/templates/gym/AutoMovieArchetypeSleeve.controls.test.ts, src/templates/gym/AutoMovieArchetypeSleeve.test.ts covers the installed plates, loose plates, spin limits and authored drawings; these cases have not run here, and independent review and CI remain outstanding.

- satisfied: true

# src/templates/gym/AutoMovieArchetypeSleeve.ts#AutoMovieArchetypeSleeve.bar

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`bar` delegates once to `src/internal/templates/gym/gym-parts/declareLoadedBarPart.ts#declareLoadedBarPart`, which emits a straight shaft leaf and mounts the two authored sleeve part occurrences at their ports through public `AutoMovieArchetypePart` declarations. The authored between length, shaft diameter, grip length, hand length, shaft mass, material, colour, drawing and both sleeve inputs pass unchanged; the helper declares the shaft, grips, sleeve mounts, ends, spins and mirror symmetry records symbolically from `MEASURE` expressions and captures. No mass distribution, centre of mass, clearance or fit is computed locally; the compiler and geometry owners evaluate the assembled copies, joints and mirror symmetry. The helper chain imports only `@automovie/interface`, public primitives and own helpers under `src/internal/templates/gym/`; no legacy `models/` module is referenced. src/templates/gym/AutoMovieArchetypeSleeve.controls.test.ts, src/templates/gym/AutoMovieArchetypeSleeve.test.ts covers the bar assembly, sleeve mounting, fit findings and authored materials; these cases have not run here, and independent review and CI remain outstanding.

- satisfied: true