# src/executable/capture/listHumanCaptureTongueActions.ts#listHumanCaptureTongueActions

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 6 files of its import closure (`listHumanCaptureTongueActions.ts`, `HUMAN_CAPTURE_TONGUE_POSES.ts`, `faceHumanCaptureAction.ts`, `AutoMovieHumanTonguePose.ts`, 2 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. Its values are preset inputs on the person's own tongue axes; it fixes no length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/head/tongue-pose/humanTonguePosePrepare.ts:40-43` clamps a pose value to the axis range without a finding. Repair: report the clamped field.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
