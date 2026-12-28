# src/primitives/closing/AutoMovieMotionClosing.ts#AutoMovieMotionClosing.close

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States that members end at no clearance to a body set: a solid meeting with the authored `depth`, a wished open value of each listed joint, one clearance goal per member over the joints it names, and optional wished values before the hold ends. Where each member stops is left to the compiler. For a thing of a known size `stands` states the closed values instead, and with no member neither the meetings nor the clearance goals are stated.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Members, joints, seconds, depth and spread are inputs, and a closed angle is stated only where the author gives it as `stands`. The builder only maps them to statements, collects the member bodies, and drops `parts` when the authored hold never ends. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionClosing.test.ts` plays `close` through the public SDK covering two sliding jaws stopping on blocks of different widths, `later` offsets, parting before the end, a member too short to reach (asserting the finding and unmet member goal in the report beside the nearest motion), a multi-joint turning-joint member (`placeReacher`), and early `until` cancellation. `AutoMovieMotionClosing.stands.test.ts` plays two joints that come to stated closed values together, stay there and stand open at the end of the hold. `AutoMovieMotionClosing.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged. No case observes the effect of the length of `parts.solid`: `test.each([0, 0.2])` asserts the same results for both, and the declaration case reads only the law of `way/apart`, not its interval. No case observes the effect of a member's `spread`.

- satisfied: false

# src/primitives/closing/AutoMovieMotionClosing.ts#AutoMovieMotionClosing.thread

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One frame goal per member on the equal-weight mean of the frames that bound its gap, with the authored wishes and movable joints. Turns stay open unless the author states them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Which member stands in which gap is the author's list. The mean is declared as a `between` frame and left to the compiler. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionClosing.test.ts` plays `thread` through the public SDK covering a moving gap with `lasts: null`, finite `lasts`, `lasts: 0`, multiple members simultaneously, an articulated two-joint digit rig, and an out-of-reach gap reporting a finding beside the nearest motion. `AutoMovieMotionClosing.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true
