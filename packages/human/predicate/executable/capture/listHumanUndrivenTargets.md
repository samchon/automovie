# src/executable/capture/listHumanUndrivenTargets.ts#listHumanUndrivenTargets

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. I read the 3 files of its import closure (`listHumanUndrivenTargets.ts`, `HUMAN_FACE_BASE_CHANNELS.ts`, `HUMAN_FACE_BASE_NAMES.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. It compares channel names, the 52 of ARKit (`src/internal/face-channels/HUMAN_FACE_BASE_NAMES.ts`), and has no coefficient.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. I read the 3 files of its import closure (`listHumanUndrivenTargets.ts`, `HUMAN_FACE_BASE_CHANNELS.ts`, `HUMAN_FACE_BASE_NAMES.ts`). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
