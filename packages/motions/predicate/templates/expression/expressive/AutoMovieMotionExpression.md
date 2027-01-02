# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.show

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`show` reads either an authored face object (`{ shows, turns, follow }`) or a named dimensionless facial channel weight and joint-angle recipe via `expressionHelpers.named(face)` in `src/internal/expression/expressionHelpers.ts` (`EXPRESSIONS` and `FACES`, using normalized 0..1 channel weights and degrees independent of rig size). `intensity`, `lag`, `linger` and each channel weight are named once through `sharedNumber`, and facial weights are scaled symbolically by `sum({ value, factor: strength })` without local JS arithmetic. It composes only public `AutoMovieMotionPosture.play` (via `expressionKeys`), `AutoMovieMotionExpression.blink` and `AutoMovieMotionAttention.eyes` on one clock, omitting `trail`, `blinks` and `eyes` when absent.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.blink

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Blinking is one `AutoMovieMotionPosture.groove` with four keys for both lids: open, shut, shut and open.

Closing, dwell, opening and gap are four authored durations. The keys declare their running sums, and the pass declares the total as its preferred period unless the author gives another. These sums are public number nodes that the staging reader resolves, so a drawn duration is one value everywhere.

The lids are open from the last key to the end of the pass. The number of passes is authored.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionExpression.ts#AutoMovieMotionExpression.play

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Authored faces in a row become one `AutoMovieMotionPosture.play`. The function only changes the way in which a value names its channel.

`valuesOf` splits a name such as `head.twist` into the part of this body and its axis, and copies the value. The time of each key, the pace, the tolerance and the rank pass through.

A channel that a key leaves out is not filled in. The primitive joins it across that key as it does for any other posture.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

