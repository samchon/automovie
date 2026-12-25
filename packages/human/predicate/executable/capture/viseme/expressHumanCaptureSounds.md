# src/executable/capture/viseme/expressHumanCaptureSounds.ts#expressHumanCaptureSounds

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. The mouth of each sound comes from one table of channel shares fitted on one head (`src/skeleton/rig/AutoMovieHumanSounds.ts:15-16`). Each channel moves the person's own lips, but no test shows that the shares give these sounds on other faces. Repair: show the sounds on unrelated faces, or derive the shares from the face's measures.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/skeleton/rig/AutoMovieHumanSounds.ts:15-17` fits its shares to "published viseme shapes" on one head and names no work. Repair: name and link the viseme shapes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. I read the 2 files of its import closure (`expressHumanCaptureSounds.ts`, `AutoMovieHumanSounds.ts`). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/buildHumanCaptureContactMatrix.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
