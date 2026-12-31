# src/model/AutoMovieGeometryPartTolerance.ts#AutoMovieGeometryPartTolerance.measureSpatialTolerance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measureSpatialTolerance` gives a scene the distance and the angle by which its shapes may be missed. `src/internal/part-model/measurePartSceneTolerance.ts` reads the compiled part-models, the rigs and, where no body has an extent, the space. Compiler asks for it in `packages/compiler/src/internal/session/part-model/defaultPartSceneTolerance.ts` when a scene states no tolerance. The limits follow from sizes, travels and margins, not from the name or kind of a model.

`src/internal/part-model/measurePartSceneTolerance.test.ts#derives spatial tolerance from local rest extents, mechanism caps, and space fallback` covers a box, a rig with a drum, a slide, a hinge, two channels and a latch, and a space alone. It would fail if one of them stopped counting. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The space is read only when no body has an extent. Existing drawn parts, solids and frames are measured, and no shape is built and no mass summed.
- Shape construction: Reviewed and applied. A cylinder is measured from its axis and radii without a mesh. A mesh gives each vertex that a face uses once, so an unused far vertex changes nothing.
- Spatial queries: Reviewed and inapplicable. The least extent over all bodies is wanted, so none can be left out by its place.
- Coupling: Reviewed and applied. The travel of a slide counts as an extent. A quarter of a margin in metres and a tenth of one in degrees cap the tolerance, as do the stated tolerances of channels. The margins come from latches and from the conditions of couplings.
- Numerical decisions: Reviewed and applied. No sign is decided. The place of the first solid is taken off before the small offsets are added, so a body far from the origin keeps its extent. A span that exceeds the range counts as none.
- Approximation: Reviewed and applied. The result is half a percent of the least extent, capped by the mechanisms. It is an input to later fits and does not bound their error.

The coordinates of a ball are named `x`, `y` and `twist` by a rig, while its product axes have other names. A latch or a condition on such a coordinate found no axis, so its margin did not cap the angle. Both the part-model and the rig now name them as the rig does. Both tables are built in the order `x`, `y`, `twist`, so the lookup of a latch now meets its axis. No case holds a ball yet.

`#deduplicates %i shared compiled models and space sections, skips space reads when bodies suffice, and matches rotated mesh bounds` runs with 16 and 32 uses. It compares a turned mesh at 0 and 1000 metres and expects the same extent within 1e-12.

Cases still due: the ball in both forms, a range that is open at one end, and a turned cylinder compared with sampled points of its surface.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each distinct compiled model, rig and section of a way is measured once per request, found by identity in sets that end with the request. The case with 16 and 32 uses counts one read of the shared scene and none of the space, where a pass without the sets would read 16 and 32. It also changes the length of a mesh, changes it back and expects the first result.

Case still due: the same count for a repeated rig.

- satisfied: true
