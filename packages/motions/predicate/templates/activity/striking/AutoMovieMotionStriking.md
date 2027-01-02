# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.blow

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`delivered` calls `AutoMovieMotionStrike.strike` for a bare limb and `AutoMovieMotionStrike.swing` when the author lists grips. Steps are an `AutoMovieMotionPassage.course`, and raised and returning ends are `AutoMovieMotionReach.bring`.

The empty or filled list of grips alone decides between the two primitives. The windup, delivery, finish, meeting law and speed pass through to the one that is called.

`turn`, `contact` and `finish` are its moments, and `end` comes with the last return. A blow that is called off keeps its course and its grips, since both stand outside the part that is cut.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.guard

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Raised ends are `AutoMovieMotionReach.bring`, eyes and head `AutoMovieMotionReach.look`, the swaying guard `AutoMovieMotionPosture.layOver`, and steps an optional `AutoMovieMotionPassage.course`.

A raise that names `guard` arrives at the common `arrival`. Any other raise keeps its own authored time. All of them stay until `end`, or open when `lasts` is `null`.

The function compares no distance to an opponent.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.defend

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Each answer is an `AutoMovieMotionReach.bring` that is there at `arrival` and stays until `leaves`. Evading steps are an `AutoMovieMotionPassage.course` from `read` on, and returns are further calls of `bring`.

`contact` is an input: the moment of the blow that is answered. The defence copies it and counts its own stay from there. It does not look for that moment.

Reaction time, arrival and stay are three authored durations in a row. A defence that comes too late for the contact stays declared as it is, for the compiler to report.

- satisfied: true

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.exchange

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every turn of the exchange is one call of this namespace's `blow` and one of `defend` for each answer. There is no other statement than the clock that joins them.

`set0` counts from the begin, and a later turn from the contact before it, by the authored `when`. `contact0` and so on name the contacts of the blows, and each defence receives the one it answers.

The loop goes through the authored turns in order. The act ends with the last blow. One shared cut calls off every blow and every defence, each with its own supports.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

