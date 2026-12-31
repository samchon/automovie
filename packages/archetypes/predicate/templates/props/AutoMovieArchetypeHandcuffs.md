# src/templates/props/AutoMovieArchetypeHandcuffs.ts#AutoMovieArchetypeHandcuffs.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHandcuffs.part` delegates directly to `declareHandcuffsPart` in `src/internal/templates/handcuffs/hand-prop-parts/declareHandcuffsPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/handcuffs/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareHandcuffsPart` selects `model` (default `"700C"`), merges `HANDCUFFS_MODELS[model]` and `HANDCUFFS_BUILD`, and passes sizes through `ownSizes` (dropping reference mass when strand/box/slot/play overrides change). Using symbolic `MEASURE` expressions (with `Math.PI` only as AST literals for `bore = perimeter / (2 * Math.PI)` and pawl limit `180 * slotDepth / (Math.PI * pivot)`), it builds the central `chain` rod and two symmetric cuff assemblies (`worn`, `linked`) each with double/single arc strands, pivot rod, extruded lock box, hinged `swing` jaw, `wear` and `keyhole` sites, key `releaseChannel` (`wornKey`/`linkedKey`), and one-way ratchet pawl `sum` coupling. `sidesAlike` pairs both cuffs, dressed via `dressPieces`/`PROP_DETAILS.handcuffs`.

The Model Compiler and geometry/physics engines evaluate path/extrusion solids, one-way pawl couplings, symmetry, mass allocation, and site frames; no local solving, tolerances, hidden repairs, or stores run here.

- satisfied: true
