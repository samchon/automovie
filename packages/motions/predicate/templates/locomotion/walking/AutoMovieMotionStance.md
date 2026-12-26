# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.still

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `bear` act keeps the four parts of both feet down and the weight over them for the stated time (`AutoMovieMotionStance.ts:44-53`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It declares the soles where they stand; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` reads the declaration of `still` for its seconds, the parts of the feet that bear and the balance with and without `balanced`. It plays no standing.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.into

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, the shift of the weight, each lifted foot and the stance with the passing of the support (`AutoMovieMotionStance.ts:72-80`, `src/internal/whole-body/stanceWays.ts:28-55`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lifted foot passes half way at a chosen height as data of the action.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` reads the declaration of `into` for the order of its beats and the parts of the feet that bear at each, with both feet that go and with one. It plays no stance.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.step

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the loading, the passing, the planting and the weight coming over that foot with the heel behind rising (`AutoMovieMotionStance.ts:93-96`, `stanceWays.ts:61-80`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats are authored data of the action with authored overrides.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` reads the declaration of `step` for the order and the seconds of its beats and the parts of the feet that bear at each. It plays no step.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.tap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A course declares the shift of the weight, a repeat one lift and tap with its rest and the contacts of the beating foot, and a course the return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats are authored data of the action with authored overrides.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` reads the declaration for `toes` and `sole`: the order and the seconds of the beats and the parts of the feet that bear. It plays no tap.

- satisfied: false
