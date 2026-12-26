# src/models/weapons/AutoMovieArchetypeSword.ts#AutoMovieArchetypeSword.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The family declares its model and variants through the SDK from `kind`, `model`, `build` and `colors`. Setting `detail` to `"high"` gives the grip an oval section and shapes the pommel. Omit it or use `"low"` for the original surfaces.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

`declareSword` binds the oval grip to its usable length and the pommel sections to the selected cap height or diameter. The blade, guard and contact sites keep their declared frames.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`src/models/weapons/AutoMovieArchetypeSword.test.ts` compares both modes at the same seed, checks the pommel span and blade contacts on straight and curved swords and verifies the closed meshes and posed solids. The family cases also cover the original declarations in `src/executable/cases/strikingCases.ts`.

- satisfied: true
