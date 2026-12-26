# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.still

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `bear` act keeps the four parts of both feet down and the weight over them for the stated time (`AutoMovieMotionStance.ts:44-53`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It declares the soles where they stand; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` plays `still` through the SDK covering instant `lasts`, `lasts: null`, `stood`, and `balanced: false`. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.into

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, the shift of the weight, each lifted foot and the stance with the passing of the support (`AutoMovieMotionStance.ts:72-80`, `src/internal/whole-body/stanceWays.ts:28-55`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lifted foot passes half way at a chosen height as data of the action.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` plays `into` through the SDK covering step order, join continuity, `first`, `left`, `right`, `hips`, `chest`, and `stood`. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.step

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the loading, the passing, the planting and the weight coming over that foot with the heel behind rising (`AutoMovieMotionStance.ts:93-96`, `stanceWays.ts:61-80`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats are authored data of the action with authored overrides.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` plays `step` through the SDK covering step order, join continuity, `sinks`, and `share`. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.tap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the shift of the weight, each lift and tap, the rests and the return with the contacts that bear (`AutoMovieMotionStance.ts:130-162`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats are authored data of the action with authored overrides.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` plays `tap` through the SDK covering `toes` vs `sole`, `rests`, `lifts`, `count`, beat order, and join continuity. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
