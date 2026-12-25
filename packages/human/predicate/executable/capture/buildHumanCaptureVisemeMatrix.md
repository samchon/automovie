# src/executable/capture/buildHumanCaptureVisemeMatrix.ts#buildHumanCaptureVisemeMatrix

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. The mouth of each sound comes from one table of channel shares fitted on one head (`src/skeleton/rig/AutoMovieHumanSounds.ts:15-16`). Each channel moves the person's own lips, but no test shows that the shares give these sounds on other faces. Repair: show the sounds on unrelated faces, or derive the shares from the face's measures.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/skeleton/rig/AutoMovieHumanSounds.ts:15-17` fits its shares to "published viseme shapes" on one head and names no work. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. Repair: name and link the viseme shapes; state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/listHumanCaptureShots.ts:18` discards a different action that has the same name, without saying so. `src/executable/capture/viseme/prepareHumanCapturePhrase.ts:30` takes `.value` of `phonemesToVisemes` and drops its findings. `src/executable/capture/viseme/prepareHumanVisemeInspection.ts:50` calls `readHumanMouthRimSides` without its `notes`, so a rim that is no single loop gives empty lip edges and no finding. 2 further places of this kind are in the closure. Repair: report or refuse the second action; return the findings; pass the notes and return them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
