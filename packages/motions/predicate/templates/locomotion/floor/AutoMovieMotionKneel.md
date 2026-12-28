# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.crouch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the still, the lowest pose, the rest and the rise with the heels and toes that bear and the balance throughout.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The depths are authored data of the action chosen by `low`; nothing is solved from a body.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionKneel.test.ts` reads from the declaration the beats, the seconds and the parts that bear of `half` and `seat` with and without a rest and a rise, and the palms of `braced`. `AutoMovieMotionKneel.bodies.test.ts` and `AutoMovieMotionKneel.manner.test.ts` play `crouch`. `AutoMovieMotionKneel.test.ts` reads the effect of `ground` on the declared supports of a half and a deep crouch, and `AutoMovieMotionKneel.bodies.test.ts` on a lifting deck (`70a94fab727`). In CI job 161781857829 on `26c017175a5` all 8 declaration cases passed, and 3 of the 4 body cases passed, the failed one being that of `kneel`. Broken: "a manner draws how long a crouch lowers, holds and rises while the hips sink and return" in `AutoMovieMotionKneel.manner.test.ts` failed in that job. `9539e9ac3ad` changed the case after that run, and no passing run of it is established, so `crouch` under a manner is unproven.

- satisfied: false

# src/templates/locomotion/floor/AutoMovieMotionKneel.ts#AutoMovieMotionKneel.kneel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One course declares the step back, the first knee, the optional second knee, the settling, the rest and the rise, with the passing of the support in its contacts and balance.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The beats are authored data of the action, and `internal/whole-body/kneelWays.ts` states both halves of the step as sums of it. The hip bend equals the authored lean where the thighs stay upright.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionKneel.test.ts` reads from the declaration the order of the knees and feet on both knees and on the heels, the seconds of every beat, how a slower step moves the later ones, and the lean. `AutoMovieMotionKneel.bodies.test.ts` plays `kneel`. Broken: that case did not finish in CI job 161700063547 on `b21a7ccde6f`, and no passing run on the current revision is established.

- satisfied: false
