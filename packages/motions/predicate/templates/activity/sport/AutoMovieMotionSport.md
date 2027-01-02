# src/templates/activity/sport/AutoMovieMotionSport.ts#AutoMovieMotionSport.implementHit

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A swing with a bat, a racket or a foot is `AutoMovieMotionStriking.blow`, the thing that is hit leaves by `AutoMovieMotionStrike.send` at `contact`, and authored steps are an `AutoMovieMotionPassage.course` beside them.

The course is taken out of the blow and stated on the same level, with `goes: null` handed to the blow, so it exists once. `turn`, `contact`, `finish` and `end` are the moments of the blow by name.

The speed or the place of the thing after the hit is the input `leaves`. No impulse is computed from the swing. `arrival` exists only for a stated place and names the end of that flight. One shared cut calls off both the blow and the outer act. The steps and the grip go on behind it.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

