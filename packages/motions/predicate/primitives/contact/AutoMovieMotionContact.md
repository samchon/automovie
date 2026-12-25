# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.hold

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States that frame `a` and frame `b` meet at `contact` and stay for `lasts`, with the authored turns, slides, lead, load, friction and tolerance, plus the stance and its bearings. Which side gives way and every unnamed joint stay open.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The call path (`act`, `meets`, `borne`, `joined`, `stood`) only assembles instants, relations and goals from the inputs. The added `over: 0` and approach from `begin` state when the meeting starts and derive nothing from a body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts:60` observes `arrives`, `lead` and a hold ended by an instant, and many staged cases hold things with people. Unproven: the effect of `load`, `friction`, `tolerance`, `cord` and `until`, and the finding for two frames that cannot meet (`AutoMovieMotionContact.ts:69`); no case lists a missed statement of a hold. Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.rest

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It is `hold` with `b` turned to face `a`, so it states one outcome: two sites resting normal to normal.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The only addition is the fixed face-to-face offset built by `facing`, a site convention that does not depend on a body.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts:78` and `:95` observe a stance base and a falling cube landing with a stated speed. Unproven: the effect of `load`, `friction` and `tolerance`, and the finding for an unreachable site (`AutoMovieMotionContact.ts:93`). Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.bear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States that each listed pair of sites meets face to face over one interval, that the listed bodies stay balanced, and the pose wished at `contact`. Everything else about the posture is left open.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Ends, balanced bodies and pose are inputs. The builder maps each end to one relation and computes no support, weight or joint value.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts:211` observes a cube that stays on a table, and `AutoMovieMotionContact.bodies.test.ts:107` a person leaning with bent elbows. Unproven: a `root`, `named` or `joints` pose given to `bear`, loss of balance, a quadruped or machine, and the finding for ends that cannot bear (`AutoMovieMotionContact.ts:126`). Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.handOver

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The holder change is declared, but `place` accepts only a frame and a target (`AutoMovieMotionContact.ts:163`), so the author cannot state the tolerance of that place or any direction of it, while turns are forced open by `placed` (`internal/statement/placed.ts`). Give `place` optional `hold` and `tolerance` and pass them into the goal at `AutoMovieMotionContact.ts:198`.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Holders, times and the place are inputs. The builder orders `contact`, `parts` and `end` from the authored overlap and computes no trajectory.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts:113` and `AutoMovieMotionContact.bodies.test.ts:76` observe a gapless pass between arms, a horse and a person, and two hooks. Unproven: `giver: null`, `place: null`, a finite `lasts`, `overlap: 0`, letting go when `until` calls the act off, and the finding for a receiver out of reach (`AutoMovieMotionContact.ts:177`). Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States a kept contact whose second frame follows an authored way in the axes of the first, with the held and open directions given by the author.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The points and pace pass into one path statement through `led`. Nothing projects them onto the surface or times them.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts:142` observes one arm wiping a table, and `cases/staged/wipeCases.ts:41` people wiping a counter, with the missed statements of a patch beyond the arm. Unproven: `way.round`, `way.attitude` other than free, `tolerance`, and a stance with bearings (`AutoMovieMotionContact.ts:226`). Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States a surface contact with open turns unless `hold` states them, and an optional way. Rolling without slip follows from the `surfaces` relation and is solved by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No radius, angle or speed is computed. The builder spreads the authored join over one relation and adds the path when a way is given.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts:157` observes one wheel turning by way over radius, and `cases/staged/rollsOn.ts:16` wheels with `way: null`. Unproven: a finite `lasts`, a stated `hold` that lets it slip, `friction`, and the finding for a way it cannot roll (`AutoMovieMotionContact.ts:269`). Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.press

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States one end touching an authored list of sites in order, each with its own arrival and stay, with authored clearance, force and held directions.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each pair of instants chains on the one before it from authored times. The index only names statements.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts:171` observes three places touched and left in turn by one arm. Unproven: a stated `force`, an absent `hold`, a `when` given as a beat, a hand with digits, and the finding for a place that cannot be reached in time (`AutoMovieMotionContact.ts:337`). Add those cases. The suite was not run in this review.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States a kept contact and the authored values of one joint of the thing in order, with their times and pace. No force is claimed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each value becomes one instant and one key. The end follows the joint because the relation holds it, not because the builder computes its path.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts:190` observes a door hinge reaching two values with the arm on its handle. Unproven: a slider joint, an axis joint, another `pace` type, `arrives` absent, a finite versus `null` `lasts`, and the finding for a value the arm cannot follow (`AutoMovieMotionContact.ts:398`). Add those cases. The suite was not run in this review.

- satisfied: false
