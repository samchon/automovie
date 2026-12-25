# src/templates/expression/expressive/AutoMovieMotionBow.ts#AutoMovieMotionBow.bow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`bow` returns one course in which the body stands, leans over the hips, stays and rises over feet that stay.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`still` and `tolerance` are required authored inputs of `IBow` (`AutoMovieMotionBow.ts:34,46,59`); the centre of mass stays over its base so the compiler solves the hip counterbalance.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionBow.test.ts` plays `bow` through the SDK and asserts the beat moments, trunk lean angle, staying feet, and upright recovery. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionBow.ts#AutoMovieMotionBow.curtsy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`curtsy` returns one course in which a foot goes behind, the hips sink and rise and the foot comes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`still`, `back`, `across`, and `settles` are required authored inputs of `ICurtsy` (`AutoMovieMotionBow.ts:34,92-96,105-119`); the builder supplies no default durations or foot offsets.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionBow.test.ts` plays `curtsy` through the SDK and asserts the beat moments, rear foot placement, hip sink, and return home. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
