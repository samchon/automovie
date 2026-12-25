# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.steps

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States ends that take turns in one cycle: each contact with its shares of the pass, optional limb bases, contacts beside the passes, a carrier way and balanced bodies. Order, phases, places and period are the author's, and the motion between contacts is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Shares of a pass become instants through `shareOf`, which only places the authored share between the edges of the cycle. No step length, swing path or timing is derived.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts:35`, `:57`, `:115` and `:138` observe two to six ends, a stand past a pass, a hanging end and a limb ramp, and staged cases walk people with `shift`, `beside` and `carrier`. Unproven: `symmetries` of an end is passed by no test or case, and no case lists a missed statement of a step for a place out of reach (`AutoMovieMotionPassage.ts:193`). Add both. The suite was not run in this review.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.repeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States parts that pass through authored positions, touches and joint bases in every pass of one cycle. Each position sets out where the one before it is left, which the statements declare.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The only repetition is one naming instant per authored pass. Shares, values and periods are inputs.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts:78` and `AutoMovieMotionPassage.bodies.test.ts:28` observe touches, bends and joint bases, and push-ups of two people. Unproven: `symmetries` of a part, `named` frames of a position, and a missed position (`AutoMovieMotionPassage.ts:310`). Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.jump

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the contacts that bear before and after, the low pose, the pose in the air, the times and optional turns. Flight height and take-off speed are left to weight and the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The moment of the air pose is declared as a share `between` `leave` and `land`. No ballistic value is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts:161` and `:220` observe a four-legged walker's parabola and its stand before the act; they are the only two calls. Unproven: `turns`, a finite `lasts`, empty `leaves` or `lands`, `named`, `joints` and `free` of the poses, a person, and the finding for a landing that cannot be met (`AutoMovieMotionPassage.ts:398`). Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.course

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States named beats with their poses, bends and turns, the contacts between beats and the spans of balance. Every time is authored and every path between the beats is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each beat counts from the one before by name. The builder maps beats, contacts and balances to statements and derives no value.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts:190` and many staged cases observe courses of people and walkers. Unproven: no case lists a missed statement of a course, so the finding for beats or contacts that cannot be met (`AutoMovieMotionPassage.ts:513`) is never observed. Add such a case. The suite was not run in this review.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States pivot contacts with the turn about their normal open, balanced bodies and one facing at an arrival. How the body turns is solved by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The facing and times are inputs; the only fixed value opens `turnY` of a pivot, which is the meaning of turning on it and depends on no body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts:239` observes a walker turning with and without a stated hold, and `cases/staged/pivotsTo.ts:27` turns people. Unproven: an authored `approach`, lost balance with `balanced: []`, and the finding for a facing that cannot be reached (`AutoMovieMotionPassage.ts:578`). Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.ride

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the joins to a carrier, the carrier's way, balanced bodies and the pose when seated. Following the carrier follows from the joins.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The carrier path is passed into one path statement unchanged and no seat or offset is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts:258` and `cases/staged/ridingCases.ts` observe riders on carts, mounts and vehicles. Unproven: every call passes `balanced: []` and `pose: UNSTATED`, so neither input is observed, and no missed seat is asserted (`AutoMovieMotionPassage.ts:624`). Add those cases. The suite was not run in this review.

- satisfied: false
