# src/templates/garments/AutoMovieArchetypeSkirtBlock.ts#AutoMovieArchetypeSkirtBlock.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSkirtBlock.block` forwards its arguments to `src/internal/templates/garments/AutoMovieArchetypeSkirt/garment-skirt/declareSkirt.ts#declareSkirt`. The public call in `src/internal/templates/garment-drafts/declareSkirtDraft.ts#declareSkirtDraft` uses this operation directly. The skirt draft forwards each quarter and hip drop to the skirt panels. The block retains waist ports, optional zip and attachment choices and scopes names only for a supplied id. The garment compiler checks the section expressions and Physics evaluates the drape.

- satisfied: true
