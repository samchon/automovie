# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.parts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns loose beats, contact and hip builders for a course instead of one named group (`AutoMovieMotionWalk.ts:224-350`). Make it internal; `walk` is the action.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It decides values the author did not state: a clearance by lifting the swing to the higher of both footholds (`AutoMovieMotionWalk.ts:287`), an arm swing when `arms` is absent, a share of 0.22 and a lift of 0.055 legs (`:224`, `:689-690`). State them as authored values or leave the clearance to the compiler.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts:18-139` inspects the declared statements only and plays nothing. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.IParts.contacts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns contacts for a course, not an action (`AutoMovieMotionWalk.ts:341-347`). Make it internal with `parts`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Where the author states no tread it chooses the heel-to-toes roll (`AutoMovieMotionWalk.ts:259`), a default policy of the builder. Require the treads.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Only declaration tests reach it; nothing plays it through the public SDK. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.IParts.hips

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns one placing, not an action (`AutoMovieMotionWalk.ts:348`). Make it internal with `parts`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It places the hips over the authored last footfalls at the authored height.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No SDK test observes it. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.foothold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns one contact, not an action (`AutoMovieMotionWalk.ts:353-358`). Make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It places the sole where the authored place says.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No unit test calls it; `walkWay.ts` uses it without assertions of its effect. The suite was not run in this review.

- satisfied: false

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

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.cycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns the inputs of `steps` instead of one named group (`AutoMovieMotionWalk.ts:414-468`). Make it internal or return the group.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It derives a physical duration, `ramp` as half of `seconds` (`AutoMovieMotionWalk.ts:434`), and defaults the hip drop, the share and the first leaving second (`:414`, `:455`). Require these as authored values.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts:97-126` inspects declarations only; `gaitOf.ts` plays it without covering `limb`, `on` or `first`. The suite was not run in this review.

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

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.marksLast

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a bare number of seconds (`AutoMovieMotionWalk.ts:554-556`). Callers should refer to the moments of the group; make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It repeats the sum of the authored and usual seconds of the beats.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts:150` compares numbers only; nothing compares it with a played moment. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.stairs

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns some inputs of a walk, not a group (`AutoMovieMotionWalk.ts:578-585`). Make it internal or return the walk of the stairs.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It fixes a physical duration of 0.85 s, the lift and the lean for every body and flight (`AutoMovieMotionWalk.ts:583`). Require them as authored values.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts:58-75` inspects declarations; `stairWay.ts` plays it without covering `down` and `each` with assertions. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.lasts

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a bare number of seconds (`AutoMovieMotionWalk.ts:588-590`). Make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It sums the authored and usual seconds of the steps.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Nothing compares it with a played moment in a test. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.ends

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a place as numbers, not a declaration (`AutoMovieMotionWalk.ts:593-598`). Make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It takes the mean of the last two authored footfalls.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No test calls it directly. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.then

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a list of footfalls, not a declaration (`AutoMovieMotionWalk.ts:601-606`). Make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It adds the authored offsets and alternates the sides.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No SDK test uses it. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.along

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a list of footfalls, not a declaration (`AutoMovieMotionWalk.ts:646-671`). Make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It divides the authored legs into equal footfalls and reads the heading from the direction of each leg.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts:140-149` checks the numbers only; nothing plays it through the public SDK with assertions. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/walking/AutoMovieMotionWalk.ts#AutoMovieMotionWalk.turns

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It returns a list of footfalls, not a declaration (`AutoMovieMotionWalk.ts:674-678`). Make it internal.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It picks the foot that goes first from the sign of the degrees when the author states none (`AutoMovieMotionWalk.ts:674`), a default policy. Require `first`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWalk.test.ts:140-149` checks the numbers only; no SDK test observes a turn on the spot. The suite was not run in this review.

- satisfied: false
