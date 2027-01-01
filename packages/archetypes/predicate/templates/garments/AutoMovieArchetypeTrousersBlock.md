# src/templates/garments/AutoMovieArchetypeTrousersBlock.ts#AutoMovieArchetypeTrousersBlock.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeTrousersBlock.block` forwards its arguments to `src/internal/templates/garments/AutoMovieArchetypeTrousers/garment-trousers/declareTrousers.ts#declareTrousers`. The public call in `src/internal/templates/garment-drafts/declareTrousersDraft.ts#declareTrousersDraft` uses this operation directly. The trouser draft supplies the four waist and seat quarters, rise, left and right legs and allowances. trouserFigures and trouserPanels declare the cut from those expressions. Pockets are selected by their options and the waist ports permit attachment. Garment compilation resolves lengths and Physics settles the panels.

- satisfied: true
