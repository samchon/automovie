# src/executable/capture/outfit/buildHumanOutfitMatrix.ts#buildHumanOutfitMatrix

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 8 of 42 files (2903 lines in the closure) are unread, such as `garmentWearerOwners.ts`, `measureGarmentWearer.ts`, `stateGarmentRings.ts`, 5 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/outfit/declareHumanOutfit.ts:202` `HALF_NECK = 0.075` m sets the shoulder tips of every person (`:48`), and `:148` fixes the hood's half neck at 0.1 m. `src/executable/capture/measureHumanCaptureBones.ts:74` `SHARED = 0.25` states no origin. Repair: derive both from the wearer's measured neck; state where the share comes from or that it is chosen.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/outfit/declareHumanOutfit.ts:42-43` throws without the authored arm, hand and knee girths, and `src/executable/buildPreparedPoseMatrix.ts:117` passes only the authored anatomy, so a person who does not state them is drawn without the outfit although the resolved body could be measured. `src/executable/capture/prepareHumanCaptureFraming.ts:40` keeps a `WeakMap` keyed by the caller's pose object, so a mutated pose reads a stale frame. The code it imports calls host math that is not exactly rounded at `src/executable/capture/outfit/declareHumanOutfit.ts:48` (`Math.tan`), `src/executable/capture/outfit/declareHumanOutfit.ts:70` (`Math.atan2`), `src/executable/capture/outfit/declareHumanOutfit.ts:71` (`Math.asin`) and 18 further places. Repair: pass the resolved body's girths; drop the `WeakMap`; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
