# src/models/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The source function `AutoMovieArchetypeBand.metres` records an inclusive metre band with its source and optional provisional mark and throws on reversed endpoints; `AutoMovieArchetypeBand.test.ts` checks a fixed metre band, its absent provisional field and reversed-endpoint refusal.

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Records a metre band from the author's endpoints and source through `createArchetypeBand`, adding the metre unit.

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The method only validates endpoint order and returns the band record; no measurement or model result is computed here.
