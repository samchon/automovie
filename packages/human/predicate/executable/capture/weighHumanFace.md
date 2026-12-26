# src/executable/capture/weighHumanFace.ts#weighHumanFace

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 2 files of its import closure (`weighHumanFace.ts`, `HUMAN_EXPRESSIONS.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. The expression shares are stated as estimates and their names have a stated source (`src/internal/face-channels/HUMAN_EXPRESSIONS.ts`); no length is scaled.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. `src/executable/capture/weighHumanFace.ts:9` `HUMAN_EXPRESSIONS[expression] ?? []` turns an unknown expression into no channel without a finding. Repair: report the unknown name.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
