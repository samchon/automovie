# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.touch

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The authored type of each end selects its primitive: a resting hand is `AutoMovieMotionContact.rest`, with `AutoMovieMotionPosture.layOver` for small strokes, a stroking one `AutoMovieMotionContact.slide`, a tapping one `AutoMovieMotionReach.repeat`, and one that misses `AutoMovieMotionReach.bring`. Hand shapes are `AutoMovieMotionPosture.show`.

An end is left at the common `leaves`, and a tapping end when its taps are over. Its shape and its return name the same moment. `end` is bounded to come after all of them.

Pressure, direction and place are inputs. The function does not look for the skin of the other body.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.highFive

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Palms meet by `AutoMovieMotionContact.rest`, and further ends, such as the raised place of a hand, come by `AutoMovieMotionReach.bring`. Both arrive at `contact`.

One instant times both partners, so nobody waits for a measured approach. The palms stay for the authored dwell until `leaves`, and the returns count from there.

A place in `offers` states only where that end is at the contact. The compiler decides which partner gives way.

- satisfied: true

# src/templates/interaction/touch/AutoMovieMotionTouch.ts#AutoMovieMotionTouch.blownKiss

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The fingers lie on the lips by `AutoMovieMotionContact.rest`, the hand goes out by `AutoMovieMotionReach.bring`, the palm opens by `AutoMovieMotionPosture.show`, and a last `bring` takes the hand back.

Sending and opening both begin at the end of the touch, which they name. The hand stays out for the authored time. Without a return the act ends then.

The moments of the act are names of these calls. The function states no face, because the lips are a separate act of the author.

The emitted declarations are read by the compiler through `readStaging` in `packages/compiler/src/internal/staging/readStaging.ts` and resolved by Kinematics in `packages/kinematics/src/internal/staging-reading/readSources.ts`.

- satisfied: true

