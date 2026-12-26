# src/executable/capture/prepareHumanCaptureCamera.ts#prepareHumanCaptureCamera

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read its one file. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. The only law is the pinhole relation between distance, range and field of view; 360 converts half angles from degrees.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/executable/capture/prepareHumanCaptureCamera.ts:40` (`Math.tan`), `src/executable/capture/prepareHumanCaptureCamera.ts:41` (`Math.atan`). Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
