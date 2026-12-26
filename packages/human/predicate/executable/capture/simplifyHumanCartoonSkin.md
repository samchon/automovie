# src/executable/capture/simplifyHumanCartoonSkin.ts#simplifyHumanCartoonSkin

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read its one file. No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. `src/executable/capture/simplifyHumanCartoonSkin.ts:18` takes 0.5 for an unstated flush and caps it at 0.3 and states no origin for either. Repair: state where both come from.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. It reads no clock or random source, keeps no state and calls no host math. Zeroing pores and oil and capping the flush is the stated purpose of the function, not a hidden repair.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
