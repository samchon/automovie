# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.release

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

A thing is held by `AutoMovieMotionContact.hold` until the authored moment, and the fingers open by `AutoMovieMotionPosture.show` from then on.

After that nothing here holds or leads the thing. Its fall belongs to the compiler. The stance is asked for at `open`, and the act ends the authored time later.

Without `opens` no posture of the hand is stated.

- satisfied: true

# src/templates/interaction/handling/AutoMovieMotionPropActs.ts#AutoMovieMotionPropActs.pushPull

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Hands at a load are one `AutoMovieMotionPassage.ride` with the handles as its seats. A load that travels gives the ride its authored way, and `AutoMovieMotionPassage.steps` walks beside it from the contact on. Returns are `AutoMovieMotionReach.bring`.

A load that is only pressed has no way, and the ride lasts the authored time. One that travels lasts until the last step, because it names the end of the walk.

The bearings of the stance end at the contact where the steps take over, and otherwise with the act. Neither the push nor the resistance of the load is worked out.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

