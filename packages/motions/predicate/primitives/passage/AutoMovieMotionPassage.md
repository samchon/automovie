# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.steps

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States ends that take turns in one cycle: each contact with its shares of the pass, optional limb bases, contacts beside the passes, a carrier way and balanced bodies. Order, phases, places and period are the author's, and the motion between contacts is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Shares of a pass become instants through `shareOf`, and `act` puts the moments and statements into one labelled group without rewriting names (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`, shareOf.ts).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts` observes two to six ends, a stand past a pass, a hanging end, a limb ramp, `symmetries` of an end, and a missed statement for a place out of reach. `AutoMovieMotionPassage.manner.test.ts` plays `shift`, but no small Passage case passes a `beside` entry, `before`, `after` or `hangs: "pass"`.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.repeat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States parts that pass through authored positions, touches and joint bases in every pass of one cycle. Each position sets out where the one before it is left, which the statements declare.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Shares, values and periods are inputs; `repeat` emits one `after` moment per authored `(name, pass)` directly without disambiguating or rewriting duplicate names (`AutoMovieMotionPassage.ts:365-384`, `AutoMovieMotionPassage.repeat.test.ts`), and `act` puts the moments and statements into one labelled group (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts` observes touches in a pass and over the border of two, bends, joint bases, an end at its target, `symmetries` of a part, `named` frames of a position and a missed position finding. No case observes the `balanced` weight of a pass.

- satisfied: false

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.jump

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the contacts that bear before and after, the low pose, the pose in the air, the times and optional turns. Flight height and take-off speed are left to weight and the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The moment of the air pose is declared as a share `between` `leave` and `land`. No ballistic value is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts` observes a four-legged walker's parabola, its stand before the act, `turns`, finite `lasts`, empty `leaves` and `lands`, `named`, `joints` and `free` of the poses, and the finding for a landing that cannot be met, and `AutoMovieMotionPassage.manner.test.ts` passes `jump` under a manner after `34ed4975e13`. Both files passed in CI job 161700063547 on `b21a7ccde6f`. The case that reads an effect of `named` and of `joints` of a pose, "a jump brings one slider to a named place and the other to its own base before takeoff", was committed after that run (`e8f98d0fc04`) and passed in CI job 161743079157 on `e545a5d01f5`.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.course

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States named beats with their poses, bends and turns, the contacts between beats and the spans of balance. Every time is authored and every path between the beats is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each beat counts from the one before by name. The builder maps beats, contacts and balances to statements and derives no value. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts` plays two hops of a walker on four legs with their poses, beats, flights and footholds, and the finding for beats or contacts that cannot be met. `AutoMovieMotionPassage.manner.test.ts` plays `course` under a manner with two seeds and two table rows (`fafbd5cb5cc`); that case, "a manner sets both the length and the lift of one course and leaves its neighbour alone", passed in the owner's local run on `42342e3fe93` with the case added, which is not a CI run.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.turn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States pivot contacts with the turn about their normal open, balanced bodies and one facing at an arrival. How the body turns is solved by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The facing and times are inputs; the only fixed value opens `turnY` of a pivot, which is the meaning of turning on it and depends on no body. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts` plays a walker that turns on its feet with and without a stated hold, an authored `approach`, empty `balanced` and the finding for a facing that cannot be reached. `AutoMovieMotionPassage.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true

# src/primitives/passage/AutoMovieMotionPassage.ts#AutoMovieMotionPassage.ride

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the joins to a carrier, the carrier's way, balanced bodies and the pose when seated. Following the carrier follows from the joins.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The carrier path is passed into one path statement unchanged and no seat or offset is computed. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionPassage.test.ts` plays a rider that goes along with a cart, non-empty `balanced`, a seated `pose` and the finding for a missed seat. `AutoMovieMotionPassage.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true
