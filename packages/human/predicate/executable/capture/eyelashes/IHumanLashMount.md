# src/executable/capture/eyelashes/IHumanLashMount.ts#IHumanLashMount.apply

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. I read the public source, but not all of its import closure: 30 of 57 files (3391 lines in the closure) are unread, such as `coverHumanLashes.ts`, `prepareHumanEyelashes.ts`, `prepareHumanLashCardMesh.ts`, 27 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/internal/eyelashes/prepareHumanLashCardMesh.ts:47` (`Math.hypot`), `src/internal/scalp-hair/bakeHumanHairAtlas.ts:80` (`Math.hypot`), `src/internal/scalp-hair/bakeHumanHairAtlas.ts:108` (`Math.hypot`) and 11 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/eyelashes/prepareHumanLashMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/eyelashes/IHumanLashMount.ts#IHumanLashMount.dispose

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. I read the public source, but not all of its import closure: 30 of 57 files (3391 lines in the closure) are unread, such as `coverHumanLashes.ts`, `prepareHumanEyelashes.ts`, `prepareHumanLashCardMesh.ts`, 27 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/internal/eyelashes/prepareHumanLashCardMesh.ts:47` (`Math.hypot`), `src/internal/scalp-hair/bakeHumanHairAtlas.ts:80` (`Math.hypot`), `src/internal/scalp-hair/bakeHumanHairAtlas.ts:108` (`Math.hypot`) and 11 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/eyelashes/prepareHumanLashMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/eyelashes/IHumanLashMount.ts#IHumanLashMount.read

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. I read the public source, but not all of its import closure: 30 of 57 files (3391 lines in the closure) are unread, such as `coverHumanLashes.ts`, `prepareHumanEyelashes.ts`, `prepareHumanLashCardMesh.ts`, 27 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/internal/eyelashes/prepareHumanLashCardMesh.ts:47` (`Math.hypot`), `src/internal/scalp-hair/bakeHumanHairAtlas.ts:80` (`Math.hypot`), `src/internal/scalp-hair/bakeHumanHairAtlas.ts:108` (`Math.hypot`) and 11 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/eyelashes/prepareHumanLashMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/eyelashes/IHumanLashMount.ts#IHumanLashMount.update

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. I read the public source, but not all of its import closure: 30 of 57 files (3391 lines in the closure) are unread, such as `coverHumanLashes.ts`, `prepareHumanEyelashes.ts`, `prepareHumanLashCardMesh.ts`, 27 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Broken. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. `src/executable/capture/hair-material/buildHumanHairTexture.ts:9` sets anisotropy 8 and states no origin. Repair: state why 8.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/internal/eyelashes/prepareHumanLashCardMesh.ts:47` (`Math.hypot`), `src/internal/scalp-hair/bakeHumanHairAtlas.ts:80` (`Math.hypot`), `src/internal/scalp-hair/bakeHumanHairAtlas.ts:108` (`Math.hypot`) and 11 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanLashMount` is a declaration without computation; it is judged by `prepareHumanLashMount` (`src/executable/capture/eyelashes/prepareHumanLashMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/eyelashes/prepareHumanLashMount.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
