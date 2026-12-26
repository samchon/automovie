# src/executable/capture/hair/listHumanHairFrames.ts#listHumanHairFrames

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 3 files of its import closure (`listHumanHairFrames.ts`, `faceHumanCaptureAction.ts`, `readHumanCaptureView.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/hair/listHumanHairFrames.ts:19` and `:63` fix camera distances of 0.55 m and 1.1 m for every head. Repair: scale the distances by the head.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/executable/capture/readHumanCaptureView.ts:25` (`Math.hypot`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
