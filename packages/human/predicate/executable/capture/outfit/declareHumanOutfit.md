# src/executable/capture/outfit/declareHumanOutfit.ts#declareHumanOutfit

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read its one file. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/outfit/declareHumanOutfit.ts:202` `HALF_NECK = 0.075` m sets the shoulder tips of every person (`:48`), and `:148` fixes the hood's half neck at 0.1 m. Repair: derive both from the wearer's measured neck.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/executable/capture/outfit/declareHumanOutfit.ts:48` (`Math.tan`), `src/executable/capture/outfit/declareHumanOutfit.ts:70` (`Math.atan2`), `src/executable/capture/outfit/declareHumanOutfit.ts:71` (`Math.asin`) and 2 further places. Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
