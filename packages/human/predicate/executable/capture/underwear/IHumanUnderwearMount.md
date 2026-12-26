# src/executable/capture/underwear/IHumanUnderwearMount.ts#IHumanUnderwearMount.dispose

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. I read the public source, but not all of its import closure: 11 of 32 files (2237 lines in the closure) are unread, such as `HUMAN_CAPTURE_KNIT.ts`, `poseGarmentWearer.ts`, `withHumanWarnings.ts`, 8 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. I read the public source, but not all of its import closure: 11 of 32 files (2237 lines in the closure) are unread, such as `HUMAN_CAPTURE_KNIT.ts`, `poseGarmentWearer.ts`, `withHumanWarnings.ts`, 8 more. The origin, unit and range of its constants are unchecked. Repair: read those files and state each constant's basis.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/internal/garment-wearer/measureGarmentWearer.ts:302` (`Math.hypot`), `src/internal/garment-wearer/measureGarmentWearer.ts:309` (`Math.atan2`), `src/internal/garment-wearer/measureGarmentWearer.ts:386` (`Math.hypot`) and 5 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false

# src/executable/capture/underwear/IHumanUnderwearMount.ts#IHumanUnderwearMount.update

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. I read the public source, but not all of its import closure: 11 of 32 files (2237 lines in the closure) are unread, such as `HUMAN_CAPTURE_KNIT.ts`, `poseGarmentWearer.ts`, `withHumanWarnings.ts`, 8 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. I read the public source, but not all of its import closure: 11 of 32 files (2237 lines in the closure) are unread, such as `HUMAN_CAPTURE_KNIT.ts`, `poseGarmentWearer.ts`, `withHumanWarnings.ts`, 8 more. The origin, unit and range of its constants are unchecked. Repair: read those files and state each constant's basis.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. `src/executable/capture/prepareHumanDrawSource.ts:18` keeps a `WeakMap`. The code it imports calls host math that is not exactly rounded at `src/internal/garment-wearer/measureGarmentWearer.ts:302` (`Math.hypot`), `src/internal/garment-wearer/measureGarmentWearer.ts:309` (`Math.atan2`), `src/internal/garment-wearer/measureGarmentWearer.ts:386` (`Math.hypot`) and 5 further places. Repair: replace it with a plain map owned by the call; take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

Unproven. This member of `IHumanUnderwearMount` is a declaration without computation; it is judged by `prepareHumanUnderwearMount` (`src/executable/capture/underwear/prepareHumanUnderwearMount.ts`), which implements it. Test code that calls it: `packages/human/src/executable/capture/underwear/prepareHumanUnderwearMount.test.ts`, `packages/human/src/executable/capture/underwear/buildHumanDressedMatrix.test.ts`. I found none that states unrelated builds, sexes, ages and proportions (or unrelated shapes and sizes) as what it varies for this promise. Repair: add such a test through the export and name what it varies.

- satisfied: false
