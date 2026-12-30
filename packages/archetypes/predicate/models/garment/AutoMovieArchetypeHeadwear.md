# src/models/garment/AutoMovieArchetypeHeadwear.ts#AutoMovieArchetypeHeadwear.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Individual gores join a band with optional front and ear extensions.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The band sectors share the authored circumference. The SDK sews the crown and measures its opening.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/garment-headwear/declareHeadwear.ts` attaches extensions to individual sectors. `src/models/garment/AutoMovieArchetypeHeadwear.test.ts#changes crown sector count and adds only the requested band extensions` changed six sectors to four. It measured 0.012 square metres per gore and 0.006 per band panel, retained the rib knit on the band and found only the brim at sector zero or only ear flaps at sectors one and three. The free edge followed those extensions. The original six-sector tests include bare and combined bands and refuse a zero height and a fractional sector count.

Four cases passed on `018df2b6652` with working changes. Archetypes needs the complete unit suite for these sources.

- satisfied: false
