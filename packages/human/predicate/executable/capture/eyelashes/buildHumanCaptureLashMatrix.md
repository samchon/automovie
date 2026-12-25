# src/executable/capture/eyelashes/buildHumanCaptureLashMatrix.ts#buildHumanCaptureLashMatrix

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 30 of 64 files (4028 lines in the closure) are unread, such as `coverHumanLashes.ts`, `prepareHumanEyelashes.ts`, `prepareHumanLashCardMesh.ts`, 27 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/eyelashes/listHumanLashFrames.ts:47` and `:72` fix camera distances of 0.16 m and 0.07 m for every head. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: scale the distances by the head; state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/eyelashes/prepareHumanLashInspection.ts:45` keeps a `WeakMap`. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/executable/capture/eyelashes/prepareHumanLashInspection.ts:59` (`Math.hypot`), `src/executable/capture/eyelashes/prepareHumanLashInspection.ts:67` (`Math.hypot`), `src/executable/capture/eyelashes/prepareHumanLashInspection.ts:95` (`Math.hypot`) and 21 further places. Repair: replace it with a plain map owned by the call; replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
