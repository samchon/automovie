# src/models/garment/AutoMovieArchetypeWrap.ts#AutoMovieArchetypeWrap.wrap

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The wrap states course width, length, lap, wearer ring and optional fastenings.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Course dimensions set the stitch runs. The SDK places the wrap and resolves its closure vertices.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/garment-cover/declareWrap.ts` advances the pivot by one width and joins the previous top to the next bottom. `src/models/garment/AutoMovieArchetypeWrap.test.ts#places one or three courses above a moved origin and sews only adjoining edges` verified each placement on the trunk, the overridden grain, allowances and the particles shared across each seam. Each tie spanned 1.02 m of the 1.2 m course. The invalid lap case named the overlap. Both passed locally at `018df2b6652` with working changes. Archetypes needs confirmation in the full suite.

- satisfied: false

# src/models/garment/AutoMovieArchetypeWrap.ts#AutoMovieArchetypeWrap.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The wrap states course width, length, lap, wearer ring and optional fastenings.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Course dimensions set the stitch runs. The SDK places the wrap and resolves its closure vertices.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The assembly in `src/models/garment/AutoMovieArchetypeWrap.ts` leaves the external ends of the courses free. `src/models/garment/AutoMovieArchetypeWrap.test.ts#sews courses while keeping the ends free between buttons or ties` found one shared seam and a single rim in all three states. Button and tie pairs spanned 800 mm and only buttons added solids. The fractional course case reported the count field. The four wrap cases passed locally at `018df2b6652` with working changes. Archetypes must verify the full suite with the revised tests.

- satisfied: false
