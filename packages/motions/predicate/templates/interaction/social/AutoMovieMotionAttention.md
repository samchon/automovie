# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.eyes

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares both eyes on the place with the arrival and the stay (`AutoMovieMotionAttention.ts:42-60`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each eye is one look with a fixed small angle as data of the action; nothing is solved.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAttention.test.ts` reads from the declaration that both eyes point at the target within a degree by their own joints. `AutoMovieMotionAttention.manner.test.ts` plays `eyes` on a gimballed rig under a manner with drawn seeds and skill table values while keeping the outside body unchanged and both eyes within angle tolerance on target.

- satisfied: true

# src/templates/interaction/social/AutoMovieMotionAttention.ts#AutoMovieMotionAttention.attend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One group declares the eyes, then the head after them, and an optional trailing carrier (`AutoMovieMotionAttention.ts:106-132`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`follows` and every field of `carrier` (`delay`, `factor`, `ramp`, `part`) are required authored inputs of `IAttend`; no default lag durations, factors, or carrier parts remain.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionAttention.test.ts` reads from the declaration that the head follows the eyes, that a carrier trails the head about both axes and when a glance ends. `AutoMovieMotionTrail.test.ts` plays the trail alone. Playing `attend` on a gimballed rig failed in kinematics in an earlier run because both `leftEye` and `rightEye` drifted ~4.2° off target at the interior moment `turned` while `head` finished turning (reported as unmet `nearest` in `played.report.statements`; routed to kinematics). In CI job 161700063547 on `b21a7ccde6f` two cases of `AutoMovieMotionAttention.bodies.test.ts` that play `attend` fail, "the head follows the eyes to the stronger one of two targets, and the chest trails it" and "a glance is over as soon as the head has turned", and no passing run of them on the current revision is established.

- satisfied: false

