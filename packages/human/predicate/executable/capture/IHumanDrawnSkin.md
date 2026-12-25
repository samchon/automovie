# src/executable/capture/IHumanDrawnSkin.ts#IHumanDrawnSkin.check

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanDrawnSkin` is a declaration without computation; it is judged by `prepareHumanDrawnSkin` (`src/executable/capture/prepareHumanDrawnSkin.ts`), which implements it. I read the 2 files of its import closure (`prepareHumanDrawnSkin.ts`, `listHumanBodyPieces.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. This member of `IHumanDrawnSkin` is a declaration without computation; it is judged by `prepareHumanDrawnSkin` (`src/executable/capture/prepareHumanDrawnSkin.ts`), which implements it. It reads the drawn copies and has no constant or length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. This member of `IHumanDrawnSkin` is a declaration without computation; it is judged by `prepareHumanDrawnSkin` (`src/executable/capture/prepareHumanDrawnSkin.ts`), which implements it. I read the 2 files of its import closure (`prepareHumanDrawnSkin.ts`, `listHumanBodyPieces.ts`). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. This member of `IHumanDrawnSkin` is a declaration without computation; it is judged by `prepareHumanDrawnSkin` (`src/executable/capture/prepareHumanDrawnSkin.ts`), which implements it. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false

# src/executable/capture/IHumanDrawnSkin.ts#IHumanDrawnSkin.read

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Holds. This member of `IHumanDrawnSkin` is a declaration without computation; it is judged by `prepareHumanDrawnSkin` (`src/executable/capture/prepareHumanDrawnSkin.ts`), which implements it. I read the 2 files of its import closure (`prepareHumanDrawnSkin.ts`, `listHumanBodyPieces.ts`). No branch, offset or constant is kept for one person, pose or garment, and no body's coordinates or posed values are stored. What it states or draws comes from its request and by the same code for every person.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Holds. This member of `IHumanDrawnSkin` is a declaration without computation; it is judged by `prepareHumanDrawnSkin` (`src/executable/capture/prepareHumanDrawnSkin.ts`), which implements it. It reads the drawn copies and has no constant or length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Holds. This member of `IHumanDrawnSkin` is a declaration without computation; it is judged by `prepareHumanDrawnSkin` (`src/executable/capture/prepareHumanDrawnSkin.ts`), which implements it. I read the 2 files of its import closure (`prepareHumanDrawnSkin.ts`, `listHumanBodyPieces.ts`). It reads no clock or random source, keeps no module-level cache or `WeakMap`, calls no inexact host math, and I found no silent default, clamp or dropped part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Broken. This member of `IHumanDrawnSkin` is a declaration without computation; it is judged by `prepareHumanDrawnSkin` (`src/executable/capture/prepareHumanDrawnSkin.ts`), which implements it. No tracked test under `packages/` or `test/` calls it by name. Repair: test it through its export on unrelated people, or on unrelated shapes and sizes if it reads no person.

- satisfied: false
