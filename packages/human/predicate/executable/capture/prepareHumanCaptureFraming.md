# src/executable/capture/prepareHumanCaptureFraming.ts#prepareHumanCaptureFraming

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 14 files of its import closure (`prepareHumanCaptureFraming.ts`, `humanCaptureSphereDistance.ts`, `measureHumanCaptureBones.ts`, `requireHumanCaptureJoint.ts`, 10 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. Repair: state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Each whole pose supplies one set of link transforms for its corners. A close-up reads the pose again, so a later edit of that pose takes effect. The mouth camera still reaches host sine in `src/internal/skin-rig/humanJawOpening.ts`. Use the deterministic geometry operation before claiming platform parity.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

`prepareHumanCaptureFraming.test.ts` checks the work per pose, the radius under repeated inputs and the change of knee centre after an edit on one synthetic rig. Verify those properties on unrelated builds.

- satisfied: false
