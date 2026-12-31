# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.panel

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`panel` delegates to `declarePanel` in `src/internal/primitives/garment-piece/declarePanel.ts`, which only wraps the authored `IAutoMovieGarmentDeclaration.IPiece` as `pieces: [piece]` and names one public port for every authored run and every lip of an authored inside opening. Each port carries the same `panel`, `edge`/`run`, `when` condition and normalized `0..1` spans; no coordinate, curve, grain, dart, placement, fabric, ply count or spacing is rewritten, evaluated or repaired. Missing or invalid coordinates, duplicate ids, invalid allowances and unknown references remain the authored data.

The geometry garment-cut owner evaluates the piece: `packages/geometry/src/internal/garment-cut/draftPanel.ts` resolves coordinates, constructions and runs, `evaluateFigures.ts` evaluates figures and wearer landmarks, `cutGarment.ts` reports range/reference findings, and `sewPanels.ts` sews edges. Ports are consumed by `AutoMovieArchetypeGarmentDraft.draft` and `AutoMovieArchetypeGarmentSeam.join`, not by this primitive. No local arithmetic, state or fallback exists.

`src/primitives/garment/piece.test.ts` covers port generation and later uses of `panel`: "keeps section ports on each block while assembling two rows of patches", "fits a local run to an external port and carries conditional references through the cut" and "pairs matching notches across blocks independently on each seam". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.strip

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`strip` delegates to `declareStrip` in `src/internal/primitives/garment-piece/declareStrip.ts`. It maps an authored numeric `width` to a literal chart coordinate and an authored figure name to `{ at: 0, plus: { [width]: 1 } }`; both are symbolic declaration encodings, not evaluated lengths. It emits four runs `bottom`, `right`, `top`, `left` at the authored origin, span, length and allowance, and adds symbolic `through` points only for requested curved ends using a `measure: "x"` coordinate with `times: 0.5`. It declares limits for positive width and length and nonnegative allowance through `garmentLimits` in the same directory; limits are compiler inputs, not local checks or repairs. The grain defaults to `{ x: 0, y: 1 }` when absent, and every other authored piece field is passed unchanged.

The geometry garment-cut owner evaluates coordinates, curves and allowances in `packages/geometry/src/internal/garment-cut/draftPanel.ts`, applies limits in `cutGarment.ts`, and samples runs in `draftPanel.ts`; physics and rendering consume the cut later. No trigonometric, fitting, clearance, numeric solver or stored state exists in the primitive or its helpers.

`src/primitives/garment/piece.test.ts` exercises `strip` through "scopes both sides of a ratio, chart factors and plate corners while preserving an external tape" and "reports a scoped bad measurement and rejects unequal seam lengths"; `src/primitives/garment/fabric.test.ts` exercises width, length, allowance, fabric and ply passthrough in "weighs a 100 by 200 mm swatch by its own material and plies". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.tube

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`tube` delegates to `declareTube` in `src/internal/primitives/garment-piece/declareTube.ts`. It declares one shared figure `id.half` as the symbolic product `[width, 0.5]`, builds two face strips `id.front` and `id.back` with that figure and curved bottom/top ends through the same builder's `declareStrip`, and joins their opposite edges through the public `AutoMovieArchetypeGarmentSeam.join`. It concatenates the two faces' `top` and `bottom` ports and carries their limits and authored placements unchanged. No width, seam length, bend or girth is calculated locally.

The geometry garment-cut owner evaluates the half-width figure in `packages/geometry/src/internal/garment-cut/evaluateFigures.ts`, drafts and joins the panels in `draftPanel.ts` and `sewPanels.ts`, and the physics garment-wear and carry paths settle the sewn topology. The compiler performs any limit checking and finding ordering.

`src/primitives/garment/piece.test.ts` covers the full girth, curved ends and both open ends in "keeps the full girth and a bend on each face of both tube ends without a fine mesh" and "closes a dart, presses a pleat and leaves both ends of a tube open". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.strap

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`strap` delegates to `declareStrap` in `src/internal/primitives/garment-piece/declareStrap.ts`. It calls the same builder's `declareStrip` with the authored width, length, allowance and free edges, defaulting the left and right edge opening names to `<id>.left` and `<id>.right`. For authored `start` and `end` lines it calls the public `AutoMovieArchetypeGarmentSeam.overlay` and returns the resulting overlays; when an end is absent it emits no overlay. All inputs, including invalid widths or off-panel lines, pass through as authored declarations.

The geometry garment-cut owner evaluates the strip and overlays through `packages/geometry/src/internal/garment-cut/draftPanel.ts`, `cutLay.ts` and `cutLips.ts`, and reports off-panel or non-sewn overlays in `cutGarment.ts`; the physics garment paths settle the resulting sewn cloth.

`src/primitives/garment/piece.test.ts` exercises `strap` in "sews scoped halves of a two-colour pennant, including an external overlay", and the sling cases "sews both ends of the shoulder strap onto an uncut sheet" and "carries a solid and reports an attachment off the sheet". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.patch

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`patch` delegates to `declarePatch` in `src/internal/primitives/garment-piece/declarePatch.ts`. It selects the authored shape variant and builds only `IAutoMovieGarmentDeclaration` data: outline vertices as runs; strip, cross and X corners from symbolic width/length coordinates (`garmentLimits` in the same directory adds declaration limits); disc, star and leaf radial points as compiler-evaluated `shift` constructions inside authored counted groups (`garmentCount` in the same directory supplies group counts and matching limits); and the leaf curves through `bend` and `segments`. `coverage` is returned unchanged and no polygon, radius, angle or arc-length calculation occurs here. Invalid counts, negative dimensions, invalid star recesses or coverage data are not filtered or repaired.

The geometry garment-cut owner evaluates the symbolic shifts, rotations, curves and coordinates in `packages/geometry/src/internal/garment-cut/draftPanel.ts` and `evaluateFigures.ts`, expands groups in `expandGarmentGroups.ts`, and reports invalid limits and geometry in `cutGarment.ts`; the compiler `AutoMovieCompiler.expandGarmentGroups` surfaces group findings. The dressing fit owner consumes `coverage` in `packages/compiler/src/internal/session/dressing/placeDressingLayers.ts`.

`src/primitives/garment/piece.test.ts` covers the patch shapes and faults in "cuts a single free perimeter without inventing a skin hold" and "keeps a patch coverage request, exposes radial ports and reports bad shapes". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.wrap

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`wrap` delegates to `declareWrap` in `src/internal/primitives/garment-piece/declareWrap.ts`. It declares shared `height` and optional `overlap` figures as raw authored values, builds one indexed strip with underarm-origin placement around the authored ring and symbolic pivot offset `-{i}`, emits one counted group of `courses` (`garmentCount` gives both count and whole-number limit), and uses public `AutoMovieArchetypeGarmentSeam.sew` for the after-first course seam and public `AutoMovieArchetypeGarmentClosure.tie` or `.button` for the authored fastening. First and last course openings and the `start`/`end` ports are declared structurally. The authored `allowance`, `width`, `length`, `overlap`, `button` body and invalid values pass through unchanged; no circumference, lap consumption, course placement or closure position is computed locally.

The geometry garment-cut owner expands the course group in `packages/geometry/src/internal/garment-cut/expandGarmentGroups.ts`, evaluates the symbolic pivot and overlap coordinates in `evaluateFigures.ts`/`draftPanel.ts`, and cuts and sews the panels in `sewPanels.ts`; `cutGarment.ts` reports invalid counts, negative laps and mismatched seams. Physics settles the sewn wrap and geometry reads its sites.

`src/primitives/garment/piece.test.ts` covers wrap in "sews courses while keeping the ends free between buttons or ties", "places one or three courses above a moved origin and sews only adjoining edges", "sews two scoped wraps through their public ends" and "requires length outside the lap and a whole number of courses". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.sling

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`sling` delegates to `declareSling` in `src/internal/primitives/garment-piece/declareSling.ts`. It calls the same builder's `declarePanel` for the authored sheet piece and `declareStrap` for each authored strap, merges their pieces, overlays, limits and ports under `<strapId>.<port>` names, and returns the authored `sites` unchanged. It evaluates no point, overlay length, mass or fit; invalid panel or strap inputs and off-panel strap lines remain in the returned declaration for the compiler and geometry to report.

The geometry garment-cut owner drafts and cuts the panels and overlays in `packages/geometry/src/internal/garment-cut/draftPanel.ts`, `cutLay.ts` and `sewPanels.ts`; `cutGarment.ts` reports off-panel attachments and findings; `packages/geometry/src/internal/garment-cut/readGarmentSite.ts` and `resolveGarmentSite.ts` read the named sites on the cut, and physics settles the cloth.

`src/primitives/garment/piece.test.ts` covers sling in "sews both ends of the shoulder strap onto an uncut sheet" and "carries a solid and reports an attachment off the sheet". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.trapezoid

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`trapezoid` delegates to `declareTrapezoid` in `src/internal/primitives/garment-piece/declareTrapezoid.ts`. It emits symbolic figures `id.waist`, `id.hem`, `id.easeFloor` as product `[-1, waist]`, and `id.width` as sum `[waist, ease, dart.intake?]`; builds four runs from symbolic shares through `share` in the same directory; optionally adds the authored dart through `declareDart`; and adds declaration limits for positive waist, nonnegative allowance, positive hem/length, positive eased waist, and valid dart intake/depth through `garmentLimits`. The authored `waist` accepts any `IAutoMovieGarmentDeclaration.Formula`, including wearer-landmark formulas, and is forwarded unchanged. No waist width, ease, dart, area or limit is calculated or clamped locally.

The geometry garment-cut owner evaluates figures including wearer landmarks in `packages/geometry/src/internal/garment-cut/evaluateFigures.ts` and `collectSectionNames.ts`, drafts coordinates and dart constructions in `draftPanel.ts`, and reports range or missing-landmark findings in `cutGarment.ts`; the compiler `dressingCuts.ts` obtains wearer sections and landmarks from the selected human, part-model or surface wearer.

`src/primitives/garment/piece.test.ts` covers trapezoid in "cuts one block's eased waist, dart intake, hem, length and gross area", "adds the cut allowance outside the stitch line", "keeps grain, ease, dart legs and stitch lines local to each block in either order", "refuses a referenced waist without its wearer", "cuts from four asymmetric arcs of contrasting surface wearers", "reproduces the same cut for the same blocks and reports impossible fields in order", "cuts symbolic wearer landmark formulas and reports missing landmarks in order" and "cuts a trapezoid from a part-model wearer section and reports a missing ring". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.block

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`block` delegates to `declareBlock` in `src/internal/primitives/garment-piece/declareBlock.ts`. It qualifies local ids and references by the authored component id while keeping public port keys unchanged, using the helpers `garmentGroupBodies.ts` and `scopeFormula.ts` in the same directory. It renames pieces, runs, points, constructions, darts, openings, figures, closures, sites, solids, seats, folds, passages, holds, limits, overlays and groups only; it walks every formula variant including section measures, wearer landmark queries, arithmetic, functions and trigonometry without evaluating them. Group index/count data and port keys stay unchanged; unknown references, invalid conditions and authored values pass through unchanged. The helper remaps object structure and contains no geometry, numeric, fit, clearance or stochastic computation and no state.

The compiler and geometry expand the scoped groups in `packages/geometry/src/internal/garment-cut/expandGarmentGroups.ts` and `AutoMovieCompiler.expandGarmentGroups`; the geometry garment-cut owner evaluates all scoped coordinates and formulas in `evaluateFigures.ts` and `draftPanel.ts`, and reports unresolved references in `cutGarment.ts`.

`src/primitives/garment/piece.test.ts` covers block scoping in "keeps section ports on each block while assembling two rows of patches", "keeps reversed ports in the block and reports a fractional row count in an unused section", "scopes both sides of a ratio, chart factors and plate corners while preserving an external tape", "fits a local run to an external port and carries conditional references through the cut", "pairs matching notches across blocks independently on each seam" and "scopes figure references inside wearer landmark formulas and keeps landmark names". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.dart

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`dart` delegates to `declareDart` in `src/internal/primitives/garment-piece/declareDart.ts`, which appends the authored dart entry unchanged to the authored piece's `darts` and returns the resulting piece through `declarePanel` in the same directory. The run, mouth position, intake, depth or tip, legs and ease are symbolic declaration values; no wedge angle, mouth position, apex or intake is computed, rounded, repaired or dropped.

The geometry garment-cut owner evaluates dart coordinates in `packages/geometry/src/internal/garment-cut/draftPanel.ts` (`drawDart`/`cutLegs` path) and `evaluateFigures.ts`, cuts and sews the dart in `cutGarment.ts` and `sewPanels.ts`, and reports invalid ranges there and in the compiler.

`src/primitives/garment/piece.test.ts` covers `dart` in "closes a dart, presses a pleat and leaves both ends of a tube open" and through the trapezoid cases "cuts one block's eased waist, dart intake, hem, length and gross area" and "keeps grain, ease, dart legs and stitch lines local to each block in either order". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.innerDart

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`innerDart` delegates to `declareInnerDart` in `src/internal/primitives/garment-piece/declareInnerDart.ts`, which appends the authored inner dart unchanged to the authored piece's `innerDarts` and returns the resulting piece through `declarePanel` in the same directory. The two tips, two legs, presence condition and ease pass straight through; no lens area, intersection or closed seam is computed locally, and malformed legs or off-cloth tips remain for the compiler to report.

The geometry garment-cut owner evaluates the inner dart in `packages/geometry/src/internal/garment-cut/draftPanel.ts` (`drawInnerDart`), cuts its hole in `cutHoles.ts` and `cutInnerDarts.ts`, and sews its closed seam in `sewPanels.ts`; the compiler and geometry report invalid geometry and ordered findings.

`src/primitives/garment/piece.test.ts` covers `innerDart` in "adds inside darts and explicit openings to a piece", including the off-cloth failure finding. These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.opening

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`opening` delegates to `declareOpening` in `src/internal/primitives/garment-piece/declareOpening.ts`. For an explicit opening it appends the authored `IAutoMovieGarmentDeclaration.IOpening` (`id`, `when`, `from`, `to`, `legs`) unchanged; for a symbolic pocket-mouth slit it calls `openingSlit` in the same directory, which only builds the authored `from`/`to` points and `legs` of the upper and lower lips, placing the lower lip's control point with symbolic `measure: "x"|"y"` coordinates from the authored mouth ends and `gap`, and naming the lips `<id>.upper`/`<id>.lower`. Both forms return `declarePanel` around the piece and its ports; no coordinate, gap, allowance or intersection is evaluated locally, and negative allowances or invalid mouth data remain unchanged.

The geometry garment-cut owner evaluates the opening coordinates and lips in `packages/geometry/src/internal/garment-cut/draftPanel.ts` (`drawOpening`) and `evaluateFigures.ts`, cuts the hole in `cutHoles.ts`/`cutOpening.ts`, and reports negative allowances and geometry findings in `cutGarment.ts`; `sewPanels.ts` sews its rims.

`src/primitives/garment/piece.test.ts` covers `opening` in "adds inside darts and explicit openings to a piece" and "hangs a pocket bag behind a symbolic slit and reports a missing upper lip". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.pocket

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`pocket` delegates to `declarePocket` in `src/internal/primitives/garment-piece/declarePocket.ts`. It declares the bag piece through `declarePanel` from the authored mouth, corners, grain, mirror, points, placement and stand z; builds its seam through public `AutoMovieArchetypeGarmentSeam.sew`, its inner overlay through public `.overlay` (reversing span directions only when the panel is mirrored), its finish through public `.finish`, and its socket site with the authored `depth`. It composes only names, declaration fields and public primitives; it evaluates no corner, bag depth, seam length or fit. Missing openings, invalid geometry and mismatched seams pass unchanged to the compiler.

The geometry garment-cut owner drafts the bag and mouth in `packages/geometry/src/internal/garment-cut/draftPanel.ts`, sews and overlays in `sewPanels.ts`/`cutLay.ts`, validates finishes and sites in `cutGarment.ts`, and gives the socket site and carried hardware through `readGarmentSite.ts`/`resolveGarmentSite.ts`; physics settles the cloth and solids.

`src/primitives/garment/piece.test.ts` covers `pocket` in "hangs a pocket bag behind a symbolic slit and reports a missing upper lip". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentPiece.ts#AutoMovieArchetypeGarmentPiece.pleat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`pleat` delegates to `declarePleat` in `src/internal/primitives/garment-piece/declarePleat.ts`. It declares one figure `id.angle` with the authored angle (default 180), calls public `AutoMovieArchetypeGarmentSeam.fold` for the authored ridge and valley lines with symbolic degree coordinates `-angle` and `+angle`, and declares an angle limit above zero and at most 180. The fold line points, piece id and condition pass unchanged; zero, negative, over-180 or fractional angles are not repaired or evaluated locally.

The geometry garment-cut owner evaluates the fold line and angle through `packages/geometry/src/internal/garment-cut/cutFold.ts`, `draftPanel.ts` and `evaluateFigures.ts`, and reports impossible angles in `cutGarment.ts`; the topology is settled by physics.

`src/primitives/garment/piece.test.ts` covers `pleat` in "keeps the ridge and valley on the drawn lines and refuses an impossible turn" and "closes a dart, presses a pleat and leaves both ends of a tube open". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true
