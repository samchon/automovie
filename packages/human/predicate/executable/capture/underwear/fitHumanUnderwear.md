# src/executable/capture/underwear/fitHumanUnderwear.ts#fitHumanUnderwear

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

Unproven. I read the public source, but not all of its import closure: 11 of 28 files (2023 lines in the closure) are unread, such as `HUMAN_CAPTURE_KNIT.ts`, `poseGarmentWearer.ts`, `withHumanWarnings.ts`, 8 more. A branch or stored table for one person cannot be ruled out. Repair: read those files and judge them.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

Unproven. I read the public source, but not all of its import closure: 11 of 28 files (2023 lines in the closure) are unread, such as `HUMAN_CAPTURE_KNIT.ts`, `poseGarmentWearer.ts`, `withHumanWarnings.ts`, 8 more. The origin, unit and range of its constants are unchecked. Repair: read those files and state each constant's basis.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

Broken. The code it imports calls host math that is not exactly rounded at `src/internal/garment-wearer/measureGarmentWearer.ts:302` (`Math.hypot`), `src/internal/garment-wearer/measureGarmentWearer.ts:309` (`Math.atan2`), `src/internal/garment-wearer/measureGarmentWearer.ts:386` (`Math.hypot`) and 5 further places. Repair: take these from `AutoMovieGeometryMath`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

`fitHumanUnderwear.test.ts` checks the original fitting result and the rounded neutral drawing on `smallWoman`, `largeWoman` and `averageMan`. A failed placement can still supply a fit, so a successful update alone cannot establish this promise. Verify the initial findings, both required areas and all three contact pairs on these builds, then cover different ages.

- satisfied: false
