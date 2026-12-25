# src/executable/capture/prepareHumanCaptureFraming.ts#prepareHumanCaptureFraming

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 14 files of its import closure (`prepareHumanCaptureFraming.ts`, `humanCaptureSphereDistance.ts`, `measureHumanCaptureBones.ts`, `requireHumanCaptureJoint.ts`, 10 more). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. Repair: state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/prepareHumanCaptureFraming.ts:40` keeps a `WeakMap` keyed by the caller's pose object, so a mutated pose reads a stale frame. The code it imports calls host math that is not exactly rounded at `src/executable/capture/prepareHumanCaptureFraming.ts:66` (`Math.tan`), `src/internal/skin-rig/humanJawOpening.ts:13` (`Math.sin`), `src/internal/skin-rig/readHumanJawPose.ts:36` (`Math.asin`) and 3 further places. Repair: drop the `WeakMap`; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
