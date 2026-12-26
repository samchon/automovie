# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.crouch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, the lowest pose, the rest and the rise with the heels and toes that bear and the balance throughout (`AutoMovieMotionKneel.ts:38-40`, `src/internal/whole-body/kneelWays.ts:48-61`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The depths are authored data of the action chosen by `low`; nothing is solved from a body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionKneel.test.ts` and `kneelCases.ts` play `crouch` through the SDK covering `half`, `seat`, `deep`, `rises: null`, `holds: 0`, `braced` true vs false, `ground`, and join continuity. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.kneel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the step back, the first knee, the optional second knee, the settling, the rest and the rise, with the passing of the support in its contacts and balance (`AutoMovieMotionKneel.ts:49-53`, `kneelWays.ts:68-118`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats are authored data of the action; the hip bend equals the authored lean where the thighs stay upright.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionKneel.test.ts` and `kneelCases.ts` play `kneel` through the SDK covering `on`, `side`, `leans`, `braced` true vs false, `rises: true` on both knees, knee contact order, and join continuity. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
