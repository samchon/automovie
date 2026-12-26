# src/models/music/AutoMovieArchetypeUprightPiano.ts#AutoMovieArchetypeUprightPiano.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `white`, `blackWidth`, `gap`, `cheek`, `fallboard`, `bedThickness`, `pedal`, `build` and `colors`. Setting `detail` to `"high"` rounds the free edges of the top lid and fallboard. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`createUprightPianoArchetype` takes the lid and fallboard widths from their boxes. It keeps the hinge edge square and places the moulding on the free edge in each lid's frame. Their angles and the key travel remain joint inputs.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/music/AutoMovieArchetypeUprightPiano.test.ts` compares both modes at the same seed, checks the lid width, hinge travel and the keys at both ends and verifies the closed meshes and posed solids. The family cases also cover the original declarations in `src/executable/cases/instrumentCases.ts`, `src/internal/instrument-construction/drawInstrument.test.ts`.

- satisfied: true
