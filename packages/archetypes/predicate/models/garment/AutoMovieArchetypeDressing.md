# src/models/garment/AutoMovieArchetypeDressing.ts#AutoMovieArchetypeDressing.layer

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Layer declarations preserve garment order, wearer landmarks and shared coverage regions.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The SDK fits the layers and measures coverage and inter-layer contact.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/garment-assembly/declareLayer.ts` preserves the placement and passage of each sheet independently. The test `src/models/garment/AutoMovieArchetypeDressing.test.ts#combines a patch and two independently placed sheets with ordered clearance and joint coverage at skin height %s` measured all six named gaps. Raising the skin by 2 mm reduces its gaps from 9, 19 and 29 mm to 7, 17 and 27 mm. The sheet and patch gaps stay at 8, 8 and 18 mm. Both cases passed at `ffe96c6b36b` with working changes.

The same file checks the two neck openings and rejects zero clearance. Its placement case preserves valid overrides on direct and referenced cuts through a JSON round trip and locates missing names on the affected layer. Archetypes needs the current full suite for these readers and the vest fits.

- satisfied: false

# src/models/garment/AutoMovieArchetypeDressing.ts#AutoMovieArchetypeDressing.draft

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Layer declarations preserve garment order, wearer landmarks and shared coverage regions.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The SDK fits the layers and measures coverage and inter-layer contact.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/internal/garment-assembly/declareDressing.ts` keeps the patch first and flattens the two-sheet group in order. Only the patch and the outer sheet contribute to the requested region in `src/models/garment/AutoMovieArchetypeDressing.test.ts#combines a patch and two independently placed sheets with ordered clearance and joint coverage at skin height %s`. A 50 mm gap between them leaves 0.04 square metres uncovered even though the inner sheet spans it. Restoring their overlap covers all 0.64 square metres. Neither case leaves an unresolved area.

Both skin heights passed at `ffe96c6b36b` with working changes. Archetypes still needs the full suite, including the separate and layered vest cases for nonplanar wearers.

- satisfied: false
