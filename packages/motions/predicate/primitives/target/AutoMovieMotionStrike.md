# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the striking frame, the target, the attitude, the speed, the windup, the meeting, the bearing of the body and the three times as author inputs (`AutoMovieMotionStrike.ts:89-95`, `363-398`). The way, the timing of the joints and the reaction to the meeting are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The turning place is declared as a shift of the target held at the contact moment (`AutoMovieMotionStrike.ts:386`) and the speed as a measured rate (`AutoMovieMotionStrike.ts:392-395`). Nothing is solved or retimed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionStrike.test.ts` and `AutoMovieMotionStrike.bodies.test.ts` cover both windups, the speed and its finding, the law, cancellation, `hold`, `approach`, and several bodies. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Adds the grips and the moment until which the thing is held to the same declarations as `strike`, so what holds the thing and when it lets go are author inputs (`AutoMovieMotionStrike.ts:118-130`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each grip becomes one declared join during the authored window (`AutoMovieMotionStrike.ts:123-126`); nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionStrike.test.ts` observes `holds: null` and finite `holds`, `hold`, `approach`, `speed: null` and a stated `speed`, a second body/thing (excavator swinging a held mass), and the finding for a grip that cannot be kept. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.launch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the thrown frame, its grips until the release, the windup, the release and either the speed or the place with which it leaves (`AutoMovieMotionStrike.ts:202-224`). The flight and the throwing movement are left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A speed leaving is a goal on the velocity and a place leaving a goal at the arrival (`AutoMovieMotionStrike.ts:219`); the builder computes no flight or speed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionStrike.test.ts` observes throwing to a place with `hold`, `leaves` with a speed and its tolerances, a `windup` of place, `release`, empty `grips`, and the finding for a throw that cannot be made. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.send

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the thing and how it leaves what has met it, and leaves the needed speed of the striker to the compiler (`AutoMovieMotionStrike.ts:244-254`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

One goal on the velocity or on the place; nothing is computed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionStrike.test.ts` and `cases/staged/gameCases.ts:151` observe `leaves` of speed (including `turnTolerance`), `leaves` of place with `hold` and `arrives`, and the finding for a speed that cannot be given. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.outcomes

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The cases and the answer to a miss are declared, but the moment `latest` is marked with a dummy question: a `condition` asks whether the first pair touches after `latest`, only so that its `active` can end the wait (`AutoMovieMotionStrike.ts:329-337`). This works around a missing time predicate, and by the contract of a condition the report answers that question for the whole window although no author asked it. Ask the compiler owner for a general moment predicate (or an instant that is the first of an event and a moment) and declare that instead.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Apart from that marker, the builder declares an event, a choice and the outward renaming of names (`AutoMovieMotionStrike.ts:319-348`). It computes nothing from a body or a way.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionStrike.test.ts` covers one touched case, one missed case, several cases, tie-breaking order when cases touch at once, and `after` later than start. Unproven: a report without unasked findings, which remains blocked by the dummy `late` condition in `AutoMovieMotionStrike.ts:329-337` (tracked under `motion-compiler-boundary`). Local Vitest was not yet run per PR #7530 rules.

- satisfied: false
