# src/templates/tiers/AutoMovieEnvironmentTiers.ts#AutoMovieEnvironmentTiers.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareTiers.ts`. Public `Space.compose` receives the author's stage as the only placement and one child with a `chain` repeat. The step holds the stated rise on `y` and run on `z` and no turn. The position of a row is not computed here, and neither is a sight line. The sights are assigned as authored, each naming its viewpoint and target by path.

Visibility belongs to Geometry. `evaluateDeclaredSights.ts` judges each declared sight on the placed result and reports a blocked view without raising a row. A sight that names a removed row gives a finding, and the remaining rows and sights stay. The template sets no standard of its own for a good view.

`src/internal/templates/childFields.ts` copies the cell without its former placement. Every row has the path `[cell, key]`, and its draw and replacement belong to that key. Reordering the keys changes where a row stands and leaves its contents. `bindPartSpace.ts` binds a replaced row from its own space alone.

The rise, run and sights reach their public fields unprocessed, which answers the clause.

- satisfied: true

