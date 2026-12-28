# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.still

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `bear` act keeps the four parts of both feet down and the weight over them for the stated time (`AutoMovieMotionStance.ts:44-53`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It declares the soles where they stand; nothing is computed.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` reads the declaration of `still` for its seconds, the parts of the feet that bear and the balance with and without `balanced`. `AutoMovieMotionStance.bodies.test.ts` plays `still` across a handoff with continuity checks, and `AutoMovieMotionStance.manner.test.ts` plays `still` under a manner with two seeds, two skill table values, outside-id preservation, and sole-hold checks.

- satisfied: true

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.into

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, the shift of the weight, each lifted foot and the stance with the passing of the support (`AutoMovieMotionStance.ts:100-119`, `src/internal/whole-body/stanceWays.ts:27-72`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The lifted foot passes half way at a chosen height as data of the action. Each foot that goes states its own beats and its own landing, named by its place in the order (`src/internal/whole-body/stanceWays.ts:27-72`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` reads the declaration of `into` for the order of its beats and the parts of the feet that bear at each, with both feet that go and with one. "a stance is taken foot by foot, with the hips lowered over it" in `AutoMovieMotionStance.bodies.test.ts` plays the whole stance and is red in CI on `34c2cd1e2b1`: the friction exceeds its bound from 1.35 s, where a foot misses its place by 3.3 mm. The case still failed in CI job 161700063547 on `b21a7ccde6f`.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.step

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the loading, the passing, the planting and the weight coming over that foot with the heel behind rising (`AutoMovieMotionStance.ts:136-151`, `src/internal/whole-body/stanceWays.ts:74-112`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`still`, `loads`, `swings`, `bears`, `sinks` and `share` are required inputs of `IStep`, and the halves and shares of them are declared sums that the compiler reads (`src/internal/whole-body/stanceWays.ts:74-112`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` reads the declaration of `step` for the order and the seconds of its beats and the parts of the feet that bear at each. "a step lifts the foot over the ground and sinks onto it" in `AutoMovieMotionStance.bodies.test.ts` plays the whole step and is red in CI on `34c2cd1e2b1`. It still failed in CI job 161700063547 on `b21a7ccde6f`.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionStance.ts#AutoMovieMotionStance.tap

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A course declares the shift of the weight, a repeat one lift and tap with its rest and the contacts of the beating foot, and a course the return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats are authored data of the action with authored overrides. `AutoMovieMotionPassage.repeat` delegates duplicate moment checking to the compiler (`AutoMovieMotionPassage.repeat.test.ts`), and `act` places statements into one labelled group without rewriting (`src/internal/statement/labelled.test.ts`, `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionStance.test.ts` reads the declaration for `toes` and `sole`: the order and the seconds of the beats and the parts of the feet that bear. The case of the taps in `AutoMovieMotionStance.bodies.test.ts` plays both ways. It is green in CI on `34c2cd1e2b1` and red on the engine since then: at the first lift the toes miss their greatest acceleration, and the support is missed at 0.8 s. The case still failed in CI job 161700063547 on `b21a7ccde6f` and passed in CI job 161781857829 on `26c017175a5`. No case plays `tap` under a manner: `AutoMovieMotionStance.manner.test.ts` plays `still` alone.

- satisfied: false
