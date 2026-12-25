# src/executable/capture/eyelashes/listHumanLashFrames.ts#listHumanLashFrames

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 3 files of its import closure (`listHumanLashFrames.ts`, `faceHumanCaptureAction.ts`, `readHumanCaptureView.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/eyelashes/listHumanLashFrames.ts:47` and `:72` fix camera distances of 0.16 m and 0.07 m for every head. Repair: scale the distances by the head.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/executable/capture/readHumanCaptureView.ts:25` (`Math.hypot`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
