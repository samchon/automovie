# src/executable/capture/prepareHumanCapturePoses.ts#prepareHumanCapturePoses

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 10 files of its import closure (`prepareHumanCapturePoses.ts`, `HUMAN_CAPTURE_STANCES.ts`, `HUMAN_CAPTURE_TOUCHES.ts`, `prepareHumanCaptureStance.ts`, 6 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/HUMAN_CAPTURE_STANCES.ts:29-141` gives the pose shares without saying that they are chosen. `src/executable/capture/listHumanClinicalJoints.ts:95` `PASSES = 60` ends the work and does not state what returns then. Repair: state that the shares are chosen poses; state the returned turn at the pass limit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/listHumanClinicalJoints.ts` returns an unconverged turn after `PASSES = 60` (`:95`) without a finding and drops a ball joint with no reading (`:42`) without saying so. Repair: report both as findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/buildHumanCaptureSurvey.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanUnderwearMatrix.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
