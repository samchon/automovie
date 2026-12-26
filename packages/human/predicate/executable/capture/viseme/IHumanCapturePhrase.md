# src/executable/capture/viseme/IHumanCapturePhrase.ts#IHumanCapturePhrase.at

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanCapturePhrase` is a declaration without computation; it is judged by `prepareHumanCapturePhrase` (`src/executable/capture/viseme/prepareHumanCapturePhrase.ts`), which implements it. The mouth of each sound comes from one table of channel shares fitted on one head (`src/skeleton/rig/AutoMovieHumanSounds.ts:15-16`). Each channel moves the person's own lips, but no test shows that the shares give these sounds on other faces. Repair: show the sounds on unrelated faces, or derive the shares from the face's measures.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanCapturePhrase` is a declaration without computation; it is judged by `prepareHumanCapturePhrase` (`src/executable/capture/viseme/prepareHumanCapturePhrase.ts`), which implements it. `src/skeleton/rig/AutoMovieHumanSounds.ts:15-17` fits its shares to "published viseme shapes" on one head and names no work. Repair: name and link the viseme shapes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanCapturePhrase` is a declaration without computation; it is judged by `prepareHumanCapturePhrase` (`src/executable/capture/viseme/prepareHumanCapturePhrase.ts`), which implements it. `src/executable/capture/viseme/prepareHumanCapturePhrase.ts:30` takes `.value` of `phonemesToVisemes` and drops its findings. Repair: return the findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanCapturePhrase` is a declaration without computation; it is judged by `prepareHumanCapturePhrase` (`src/executable/capture/viseme/prepareHumanCapturePhrase.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/viseme/prepareHumanCapturePhrase.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
