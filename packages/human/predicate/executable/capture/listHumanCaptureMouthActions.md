# src/executable/capture/listHumanCaptureMouthActions.ts#listHumanCaptureMouthActions

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 15 files of its import closure (`listHumanCaptureMouthActions.ts`, `faceHumanCaptureAction.ts`, `listHumanCaptureTongueActions.ts`, `AutoMovieHumanJawPose.ts`, 11 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. Its shares are preset inputs of the capture, its jaw places are shares of the person's own reach, and the ARKit page it rests on is linked.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/internal/head/tongue-pose/humanTonguePosePrepare.ts:40-43` clamps a pose value to the axis range without a finding. The code it imports calls host math that is not exactly rounded at `src/internal/skin-rig/humanJawOpening.ts:13` (`Math.sin`), `src/internal/skin-rig/readHumanJawPose.ts:36` (`Math.asin`), `src/internal/skin-rig/humanJawCircleDistance.ts:8` (`Math.hypot`) and 2 further places. Repair: report the clamped field; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/listHumanCaptureMouthActions.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
