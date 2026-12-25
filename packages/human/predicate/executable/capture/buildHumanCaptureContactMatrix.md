# src/executable/capture/buildHumanCaptureContactMatrix.ts#buildHumanCaptureContactMatrix

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 17 of 54 files (2819 lines in the closure) are unread, such as `drawHumanTissue.ts`, `judgeHumanSelfContact.ts`, `prepareHumanContactParity.ts`, 14 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/skeleton/rig/AutoMovieHumanSounds.ts:15-17` fits its shares to "published viseme shapes" on one head and names no work. `src/executable/capture/HUMAN_CAPTURE_STANCES.ts:29-141` gives the pose shares without saying that they are chosen. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. 1 further places of this kind are in the closure. Repair: name and link the viseme shapes; state that the shares are chosen poses; state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/listHumanCaptureShots.ts:18` discards a different action that has the same name, without saying so. `src/executable/capture/prepareHumanCaptureFraming.ts:40` keeps a `WeakMap` keyed by the caller's pose object, so a mutated pose reads a stale frame. `src/executable/capture/listHumanClinicalJoints.ts` returns an unconverged turn after `PASSES = 60` (`:95`) without a finding and drops a ball joint with no reading (`:42`) without saying so. 1 further places of this kind are in the closure. Repair: report or refuse the second action; drop the `WeakMap`; report both as findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/buildHumanCaptureContactMatrix.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
