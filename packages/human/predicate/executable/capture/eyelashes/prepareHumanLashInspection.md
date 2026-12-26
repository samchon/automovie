# src/executable/capture/eyelashes/prepareHumanLashInspection.ts#prepareHumanLashInspection

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 2 files of its import closure (`prepareHumanLashInspection.ts`, `readHumanLashSeat.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. It measures hits of the caller's shafts; `ROOT_CONTACT = 1e-9` m (`:242`) is stated as far below a lash radius and far above binary64 roundoff at a metre.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/eyelashes/prepareHumanLashInspection.ts:45` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/executable/capture/eyelashes/prepareHumanLashInspection.ts:59` (`Math.hypot`), `src/executable/capture/eyelashes/prepareHumanLashInspection.ts:67` (`Math.hypot`), `src/executable/capture/eyelashes/prepareHumanLashInspection.ts:95` (`Math.hypot`) and 4 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. Test code that calls it: `packages/human/src/executable/capture/eyelashes/prepareHumanLashInspection.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
