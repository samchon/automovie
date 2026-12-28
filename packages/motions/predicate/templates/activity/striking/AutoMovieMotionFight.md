# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`guard` returns one act that steps into the stance, raises both fists and keeps it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lead`, `ground` and `stance` are required inputs of `IGuard`. The stance says how long each beat lasts, where the foot, the hips and the fists go and when the hands close.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFight.test.ts` reads from the declaration, for either foot ahead, which soles bear in each beat, how long the beats last and that both fists come to the jaw with the guard. Broken: the guard cases of `AutoMovieMotionFight.bodies.test.ts` and `AutoMovieMotionFight.manner.test.ts` fail in CI job 161541813975 on `2619dfed0b8`.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.strike

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`strike` returns one act that steps into the guard, lands the blow out of it and comes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`lead`, `ground`, `stance`, `blow`, `timing`, `against` and `speed` are required inputs of `IStrike`. The other side and the half turn of a foot that is drawn back are sums of numbers of the blow, which the compiler reads.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionFight.test.ts` reads from the declaration which soles bear in each beat of a kick and of a jab, that a kick is mirrored with the other foot ahead, how far the hips turn back and which moments of the blow are those of the act. Broken: the blow cases of `AutoMovieMotionFight.bodies.test.ts` and `AutoMovieMotionFight.manner.test.ts` fail in CI job 161541813975 on `2619dfed0b8`.

- satisfied: false

