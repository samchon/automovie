# src/executable/capture/IHumanClinicalJoint.ts#IHumanClinicalJoint.state

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanClinicalJoint` is a declaration without computation; it is judged by `listHumanClinicalJoints` (`src/executable/capture/listHumanClinicalJoints.ts`), which implements it. I read the 3 files of its import closure (`listHumanClinicalJoints.ts`, `nameHumanRigValues.ts`, `AutoMovieHumanoidBoneParents.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanClinicalJoint` is a declaration without computation; it is judged by `listHumanClinicalJoints` (`src/executable/capture/listHumanClinicalJoints.ts`), which implements it. `src/executable/capture/listHumanClinicalJoints.ts:95` `PASSES = 60` ends the work and does not state what returns then. Repair: state the returned turn at the pass limit.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanClinicalJoint` is a declaration without computation; it is judged by `listHumanClinicalJoints` (`src/executable/capture/listHumanClinicalJoints.ts`), which implements it. `src/executable/capture/listHumanClinicalJoints.ts` returns an unconverged turn after `PASSES = 60` (`:95`) without a finding and drops a ball joint with no reading (`:42`) without saying so. Repair: report both as findings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanClinicalJoint` is a declaration without computation; it is judged by `listHumanClinicalJoints` (`src/executable/capture/listHumanClinicalJoints.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/listHumanClinicalJoints.test.ts`, `packages/human/src/executable/capture/buildHumanCaptureSurvey.test.ts`, `packages/human/src/executable/capture/prepareHumanCaptureStance.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
