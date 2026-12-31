# src/primitives/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.button

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`button` delegates to `declareButton` in `src/internal/primitives/garment-closure/declareButton.ts`. It takes the authored declaration-level closure pair (`IAutoMovieGarmentDeclaration.IClosure` of flat `IClosureSite` panel points), ledge position and optional body; when the body is absent it uses the published `GARMENT_FASTENERS.shirtButton` estimate from `src/internal/primitives/garment-closure/GARMENT_FASTENERS.ts` (built by `garmentButton.ts` from `PLASTIC_MATERIAL.ts`). It emits the closure pair and calls `declareHardware.ts` in the same directory for the ledge site and solid. No length, mass, density or material is solved or repaired; custom and invalid bodies pass unchanged.

The geometry garment-cut owner evaluates the declaration points into the cut `IAutoMovieGarmentClosure` vertices in `packages/geometry/src/internal/garment-cut/sewPanels.ts`, validates the ledge site in `cutGarment.ts`, computes mass through `cutSolid.ts` and site frames through `readGarmentSite.ts`/`resolveGarmentSite.ts`; physics carries the solid and cloth, and the compiler reports findings.

`src/primitives/garment/closure.test.ts` covers `button` in "carries solids and ordered slider stops with scoped fastenings", "preserves each fastener's own solid when its body is supplied" and "scopes the opening in a metal frame and omits a disabled frame and its site". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.zipper

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`zipper` delegates to `declareZipper` in `src/internal/primitives/garment-closure/declareZipper.ts`. It calls `declarePairs.ts` in the same directory for the ordered teeth and, only when teeth are present, calls `declareHardware.ts` with the authored open-end `at` position, ordered stop positions from the generated pair ids and the authored body or `GARMENT_FASTENERS.slider` from `GARMENT_FASTENERS.ts`. Empty teeth keep the lacing count limit and produce no slider; invalid counts, positions and bodies pass unchanged with no local mass, length or stop solving.

The geometry garment-cut owner resolves declaration closure points and stops into cut vertices in `packages/geometry/src/internal/garment-cut/sewPanels.ts` and `cutGarment.ts`, evaluates solid mass in `cutSolid.ts`, and makes site frames in `readGarmentSite.ts`; physics carries the slider and cloth, and the compiler reports findings.

`src/primitives/garment/closure.test.ts` covers `zipper` in "carries solids and ordered slider stops with scoped fastenings", "preserves each fastener's own solid when its body is supplied" and "refuses lacing without a crossover, a zipper without teeth and a finish with bad plies". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.lacing

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`lacing` delegates to `declarePairs` in `src/internal/primitives/garment-closure/declarePairs.ts`. It names each authored left/right declaration closure site pair (`<id>.<index>`) as an `IAutoMovieGarmentDeclaration.IClosure` unchanged and emits one minimum-one count limit at `<id>.pairs`. It computes no closure coordinate, spacing or count and does not repair empty or duplicate pairs; the compiler reports the count and reference findings.

The geometry garment-cut owner locates and evaluates the closure sites in `packages/geometry/src/internal/garment-cut/sewPanels.ts`, validates them in `cutGarment.ts`, and carries them through `readGarmentSite.ts`; physics uses the closure pairs as cloth ties.

`src/primitives/garment/closure.test.ts` covers `lacing` in "carries solids and ordered slider stops with scoped fastenings" and "refuses lacing without a crossover, a zipper without teeth and a finish with bad plies". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.tie

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`tie` delegates to `declareTie` in `src/internal/primitives/garment-closure/declareTie.ts`, which returns the authored `IAutoMovieGarmentDeclaration.IClosure` unchanged in a closures contribution. No knot position, length or closure topology is computed or repaired; invalid points or references remain authored.

The geometry garment-cut owner evaluates the declaration closure points into cut vertices in `packages/geometry/src/internal/garment-cut/sewPanels.ts` and reports findings in `cutGarment.ts`; physics uses the closure as a knot tie after sewing.

`src/primitives/garment/closure.test.ts` covers `tie` in "carries solids and ordered slider stops with scoped fastenings"; `src/primitives/garment/piece.test.ts` exercises it through wrap in "sews courses while keeping the ends free between buttons or ties" and "places one or three courses above a moved origin and sews only adjoining edges". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.hardware

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`hardware` delegates to `declareHardware` in `src/internal/primitives/garment-closure/declareHardware.ts`, which emits the authored site and one solid bound by `solidAt.ts` in the same directory to the site id, copying the site's `when` condition onto the solid. The body shape, offset, turn, mass or density, material and inactive conditions are passed through unchanged; no mass, volume, contact or placement is calculated or repaired here.

The geometry garment-cut owner validates the site and solid in `packages/geometry/src/internal/garment-cut/cutGarment.ts`, computes solid mass or density effects in `cutSolid.ts`, and reads the site frame in `readGarmentSite.ts`/`resolveGarmentSite.ts`; physics carries the solid; compiler findings report invalid references, dual or absent mass inputs and shape errors.

`src/primitives/garment/closure.test.ts` covers `hardware` in "carries solids and ordered slider stops with scoped fastenings" and "scopes the opening in a metal frame and omits a disabled frame and its site"; `src/primitives/garment/piece.test.ts` covers it in "carries a solid and reports an attachment off the sheet". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.placket

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`placket` delegates to `placketPart` in `src/internal/primitives/garment-closure/placketPart.ts`. For each authored mark it calls `declareHardware.ts` in the same directory with a named mark site (`<prefix><index>`, point and toward point) and the authored body, then returns the collected sites and solids. It names positions structurally and performs no coordinate, spacing, button mass or spacing calculation; empty marks returns empty lists and invalid marks or bodies pass unchanged.

The geometry garment-cut owner resolves mark sites and solid mass in `packages/geometry/src/internal/garment-cut/sewPanels.ts`, `cutGarment.ts`, `cutSolid.ts` and `cutSite.ts`, and reports findings; physics carries the solids.

`src/primitives/garment/closure.test.ts` covers `placket` in "places placket sites and a pull with ordered closure stops". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true

# src/primitives/garment/AutoMovieArchetypeGarmentClosure.ts#AutoMovieArchetypeGarmentClosure.pull

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`pull` delegates to `pullPart` in `src/internal/primitives/garment-closure/pullPart.ts`. With no authored marks it returns empty `sites` and `solids`; otherwise it builds the open-rest mark and ordered stop list from the authored marks and optional top (`closure` ids `<closure>.<index>` or the authored top closure name), and calls `declareHardware.ts` in the same directory with the authored body or `GARMENT_FASTENERS.slider` from `GARMENT_FASTENERS.ts`. It calculates no slider travel, stop position or mass; invalid references and bodies pass unchanged for the compiler.

The geometry garment-cut owner resolves mark sites and stops in `packages/geometry/src/internal/garment-cut/sewPanels.ts`, validates closure/stop references and solid mass in `cutGarment.ts` and `cutSolid.ts`, and makes site frames through `readGarmentSite.ts`; physics carries the moving slider and cloth.

`src/primitives/garment/closure.test.ts` covers `pull` in "places placket sites and a pull with ordered closure stops". These cases are written but have not run on this revision; independent review is outstanding.

- satisfied: true
