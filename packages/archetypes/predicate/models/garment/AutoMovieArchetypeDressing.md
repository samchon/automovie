# src/models/garment/AutoMovieArchetypeDressing.ts#AutoMovieArchetypeDressing.layer

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Layer declarations preserve garment order, wearer landmarks and shared coverage regions.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The SDK fits the layers and measures coverage and inter-layer contact.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeDressing.test.ts` checks both neck openings on independently placed sheets and the finding for an invalid clearance. Inline and referenced patches keep their valid placements and report every unknown piece after a JSON round trip. Correcting the names clears the findings.

- satisfied: true

# src/models/garment/AutoMovieArchetypeDressing.ts#AutoMovieArchetypeDressing.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Layer declarations preserve garment order, wearer landmarks and shared coverage regions.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The SDK fits the layers and measures coverage and inter-layer contact.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeDressing.test.ts` exercises this operation through the SDK. The innermost patch and outer sheet jointly cover the requested region. Three pairwise gaps account for cloth thickness.

- satisfied: true
