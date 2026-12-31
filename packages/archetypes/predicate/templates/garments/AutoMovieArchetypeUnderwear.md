# src/templates/garments/AutoMovieArchetypeUnderwear.ts#AutoMovieArchetypeUnderwear.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`block` delegates once to `src/internal/templates/garments/AutoMovieArchetypeUnderwear/underwear/underwearPanels.ts#underwearPanels`, which dispatches to `UNDERWEAR_PANELS` (`declareBra`, `declareBriefs`, `declareBoxerBriefs` in the same owned directory) and wraps piece ports with `AutoMovieArchetypeGarmentPiece.panel` and optional `AutoMovieArchetypeGarmentPiece.block`. The selected garment name, measures, cut, block proportions and block options emit symbolic figure (`sqrt` nodes for diagonal stand depth and projected bra chest reach, with no host `Math.*` calls), unknown, solve, piece, port, seam, site and limit declarations; no circumferential, fork, dart, fit or clearance math is evaluated locally. Geometry and Physics own cutting, solving, fit and findings.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeUnderwear.ts#AutoMovieArchetypeUnderwear.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` delegates once to `src/internal/templates/garments/AutoMovieArchetypeUnderwear/underwear/declareUnderwear.ts#declareUnderwear`, composing the public garment draft and dressing primitives with the owned panel helper and authored measures, cloth, coverage and layer overrides. It returns layer declarations and coverage regions without local fit, clearance, stretch or coverage evaluation. Geometry and Physics evaluate the layers and coverage and report findings.

- satisfied: true
