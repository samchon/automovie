# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.crouch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, the lowest pose, the rest and the rise with the heels and toes that bear and the balance throughout (`AutoMovieMotionKneel.ts:38-40`, `src/internal/whole-body/kneelWays.ts:48-61`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The depths are authored data of the action chosen by `low`; nothing is solved from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`kneelCases.ts` plays `half`, `seat` and `deep` with `braced: false` once and asserts the knee bend. Unproven: `rises: null`, `holds: 0`, the effect of `braced` and of `ground`, and continuity at the joins. The suite was not run in this review.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.kneel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the step back, the first knee, the optional second knee, the settling, the rest and the rise, with the passing of the support in its contacts and balance (`AutoMovieMotionKneel.ts:49-53`, `kneelWays.ts:68-118`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats are authored data of the action; the hip bend equals the authored lean where the thighs stay upright.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`kneelCases.ts` covers `on`, `side`, `leans`, `rises` and `braced: false`, but asserts only the thigh and knee angles. Unproven: the effect of `leans` and `braced`, `rises` on both knees, the order of the knees and continuity. The suite was not run in this review.

- satisfied: false
