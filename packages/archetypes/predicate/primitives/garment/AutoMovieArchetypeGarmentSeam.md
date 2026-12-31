# src/primitives/garment/AutoMovieArchetypeGarmentSeam.ts#AutoMovieArchetypeGarmentSeam.join

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`join` delegates to `joinPorts` in `src/internal/primitives/garment-seam/joinPorts.ts`. It returns an `IAutoMovieGarmentSeam` with the authored `id`, `ease`, `mark` and other seam fields, copies the first port's spans as given, reverses the second port's span order and swaps each span's `from`/`to` values while preserving its panel, edge and condition. No stitch location, arc length, seam closure, ease distribution or repair is calculated here; unequal lengths, empty spans and invalid references remain for the compiler.

The geometry garment-cut owner evaluates seam spans and ease in `packages/geometry/src/internal/garment-cut/cutStitch.ts` and `sewPanels.ts`, fits seam lengths in `cutLength.ts`, and reports invalid or mismatched seams in `cutGarment.ts`; physics closes the sewn particles.

`src/primitives/garment/seam.test.ts` covers `join` in "reverses the second port and sews matching stitch lines" and through piece tests "fits a local run to an external port and carries conditional references through the cut", "sews scoped halves of a two-colour pennant, including an external overlay", "pairs matching notches across blocks independently on each seam" and "sews two scoped wraps through their public ends". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentSeam.ts#AutoMovieArchetypeGarmentSeam.sew

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sew` delegates to `sewPart` in `src/internal/primitives/garment-seam/sewPart.ts`. `runOf` in the same directory reads each authored run name or `{ run, when }` record; `sewPart` builds `0..1` spans and run names for the authored `a` and `b` pieces and their `runs`/`others` lists (reversing corresponding second-side order) and calls `joinPorts` in the same directory. The authored `ease`, `mark`, `id` and conditions pass unchanged, with no length or notch computation and no fallback for missing runs.

The geometry garment-cut owner evaluates the resulting seam in `packages/geometry/src/internal/garment-cut/cutStitch.ts`, matches and sews runs in `sewPanels.ts`, and reports unequal lengths or missing runs in `cutGarment.ts`; physics closes sewn edges.

`src/primitives/garment/seam.test.ts` covers `sew` in "sews whole runs of two side-by-side pieces with correspondence and conditions". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentSeam.ts#AutoMovieArchetypeGarmentSeam.overlay

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`overlay` delegates to `overlayPort` in `src/internal/primitives/garment-seam/overlayPort.ts`. It copies the authored overlay fields (`id`, `when`, `onto`, `side`) and sets `runs` to the port's directed spans unchanged. It performs no line sampling, length matching, side projection or offset calculation; invalid lines or panels are preserved for the compiler.

The geometry garment-cut owner evaluates overlay spans and the `onto` line in `packages/geometry/src/internal/garment-cut/cutLay.ts` and `cutLips.ts`, sews the pairs in `sewPanels.ts`, and reports off-panel or unavailable geometry in `cutGarment.ts`; physics settles the sewn overlay.

`src/primitives/garment/seam.test.ts` covers `overlay` in "sews a port onto a line inside another panel"; `src/primitives/garment/piece.test.ts` exercises it through "sews scoped halves of a two-colour pennant, including an external overlay" and sling cases. These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentSeam.ts#AutoMovieArchetypeGarmentSeam.fold

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`fold` delegates to `declareFold` in `src/internal/primitives/garment-seam/declareFold.ts`, which returns the authored `IAutoMovieGarmentFold` unchanged in a `folds` contribution. The piece, line points or run list, condition and signed angle coordinate are passed through without evaluation; invalid angles, unknown pieces or lines off the cloth are not repaired.

The geometry garment-cut owner evaluates the line and angle in `packages/geometry/src/internal/garment-cut/cutFold.ts`, drafts its points through `draftPanel.ts`, and reports invalid angles or lines in `cutGarment.ts`; physics settles the folded cloth.

`src/primitives/garment/seam.test.ts` covers `fold` in "adds one pressed fold with its signed angle and reports impossible angles", and `src/primitives/garment/piece.test.ts` exercises it through `pleat` in "keeps the ridge and valley on the drawn lines and refuses an impossible turn". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentSeam.ts#AutoMovieArchetypeGarmentSeam.finish

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`finish` delegates to `declareFinish` in `src/internal/primitives/garment-seam/declareFinish.ts`, which returns the authored `IAutoMovieGarmentFinish` unchanged in a `finishes` contribution. The opening or overlay name and ply count are passed through; invalid names, nonpositive plies and duplicate finishes are left for the compiler.

The geometry garment-cut owner validates finishes in `packages/geometry/src/internal/garment-cut/cutGarment.ts`, applies their ply counts in `cutPlies.ts`, and folds or cuts the turned edges in `sewPanels.ts`; physics uses the resulting thickness and plies.

`src/primitives/garment/seam.test.ts` covers `finish` in "adds one edge finish and reports unknown openings and wrong plies", and `src/primitives/garment/closure.test.ts` covers the same faulty finish through `hardware` in "refuses lacing without a crossover, a zipper without teeth and a finish with bad plies". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true
