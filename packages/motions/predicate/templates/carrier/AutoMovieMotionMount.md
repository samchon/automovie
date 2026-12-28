# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.mount

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`mount` returns one act: hold, step up, bring the other leg over and sit, with the free leg kept clear.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`passes`, `clears`, `mount`, `seatHold`, and explicit beat `times` are required authored inputs of `IMount`. The places of the foot that goes over are stated in legs beside the seat, and no default clearance, duration, beat shares, seat tolerances, or frame-body guessing remain.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionMount.test.ts` reads the declaration for the order of the beats, the hips over the step, the places of the foot that goes over from either side and the clearance of its leg. It plays the seat contact alone, which is approached late today, and it plays no whole mount.

- satisfied: false

# src/templates/carrier/AutoMovieMotionMount.ts#AutoMovieMotionMount.dismount

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`dismount` returns one act: rise, bring the far leg back, step down and let go.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`passes`, `clears`, `mount`, `seatHold`, `footHold`, explicit beat `times`, and explicit `landing` offsets are required authored inputs of `IDismount`; no default durations, beat shares, landing places, or foot tolerances remain.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionMount.test.ts` reads the declaration for the order of the beats, the hips over the step, the places of the foot that goes over and the bounds of the landing foot. It plays the landing contact alone, which does not arrive today, and it plays no whole dismount.

- satisfied: false
