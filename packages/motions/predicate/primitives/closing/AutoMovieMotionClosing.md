# src/primitives/closing/AutoMovieMotionClosing.ts#AutoMovieMotionClosing.close

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States that members end at no clearance to a body set: a solid meeting with the authored `depth`, a wished open value of each listed joint, one clearance goal per member over the joints it names, and optional wished values before the hold ends. Where each member stops is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Members, joints, seconds, depth and spread are inputs, and no closed angle is stated. The builder only maps them to statements, collects the member bodies, and drops `parts` when the authored hold never ends.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionClosing.test.ts:40` and `:62` observe two sliding jaws stopping on a block, the `later` offset and opening before the end. Unproven: a member too short to touch and the finding that names it (`AutoMovieMotionClosing.ts:126`), a member of several joints or segments, `until`, and any body with turning joints. Add those cases with a report assertion on the unmet member. The suite was not run in this review.

- satisfied: false

# src/primitives/closing/AutoMovieMotionClosing.ts#AutoMovieMotionClosing.thread

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One frame goal per member on the equal-weight mean of the frames that bound its gap, with the authored wishes and movable joints. Turns stay open unless the author states them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Which member stands in which gap is the author's list. The mean is declared as a `between` frame and left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionClosing.test.ts:90` observes one arm tip in the middle of two moving posts. Unproven: a finite `lasts`, `lasts: 0`, several members, a body with digits, and the finding for a gap out of reach (`AutoMovieMotionClosing.ts:231`). Add those cases. The suite was not run in this review.

- satisfied: false
