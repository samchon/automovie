# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.guard

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`guard` composes public `AutoMovieMotionPassage.course` (from `fightCourse` in `src/internal/fight/fightCourse.ts`), `AutoMovieMotionStriking.guard` and `AutoMovieMotionPosture.show` on one clock from the caller's authored `lead`, `stood`, `ground` and `stance` timings and leg/arm-share offsets. `taken`, `sharedMoment` and `sharedFrame` name deferred stance offsets, origin and ground once so both fists and footwork share one draw. The internal `fist` helper uses `fistRaised` and `grip.shape({ body, side }, "fist")` in `src/internal/handling/grip.ts`, which emits dimensionless per-digit joint-angle bends from `FINGERS.fist` applicable to any rigged hand without body-specific lengths or local arithmetic. No balance simulation or collision response is emitted.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.strike

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`strike` composes public `AutoMovieMotionPassage.course`, `AutoMovieMotionReach.through` (when `against` is `null`) or `AutoMovieMotionStriking.blow` (with an opponent target), `AutoMovieMotionStriking.guard`, `AutoMovieMotionReach.bring` and `AutoMovieMotionPosture.show` on one clock from authored `blow`, `timing`, `lead`, `stance`, `against` and `speed` inputs. Mirroring by `lead` uses symbolic `sum({ value, factor: outOf(lead) })` and `limbsOf(body).legs`, with `sharedNumber` naming headings and offsets once across beats; `strikingEnd` in `src/internal/fight/strikingEnd.ts` maps the authored `IBlow.End` site role to public `AutoMovieMotionFrame.on` and `aligned` frame references through `bodyOf.part` without numeric solving or body-specific constants, and `grip.shape` emits dimensionless joint-angle finger bends for `AutoMovieMotionPosture.show`. Empty `balanced: []` and omitted optional chest/elbow/shadow-return statements avoid simulation and redundant declarations.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

