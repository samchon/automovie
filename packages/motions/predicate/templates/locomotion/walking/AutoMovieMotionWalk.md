# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, every off, passing and landing with the passing of the support and the balance before and after (`AutoMovieMotionWalk.ts:365-368`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Its parts decide a swing clearance, an arm swing, the share of both feet and the lift when the author states none (`AutoMovieMotionWalk.ts:224`, `287`, `689-690`). State these as authored values or leave them to the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts` inspects declarations only; staged walks play through the SDK without covering each option. Unproven through the SDK: order, continuity, `slope`, `waits`, `toes`, `passes`, `bobs`, `sinks`, `leans`, `arms`, `carries`. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.onMarks

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares each leaving, passing and landing on a stated mark with the contacts that bear and the balance before and after (`AutoMovieMotionWalk.ts:521-551`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

An absent `lift` becomes 0.055 legs, a clearance over the two places chosen by the builder (`AutoMovieMotionWalk.ts:537`), and `shared` and the first wait default likewise. Require them or leave the clearance to the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No colocated test calls it; `stepsTo.ts` plays it. Unproven: `ground`, `rests`, `waits`, `leans`, `lift`, `until`, order and continuity. The suite was not run in this review.

- satisfied: false

