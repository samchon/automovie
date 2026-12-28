# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.hold

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States that frame `a` and frame `b` meet at `contact` and stay for `lasts`, with the authored turns, slides, lead, load, friction and tolerance, plus the stance and its bearings. Which side gives way and every unnamed joint stay open.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The call path (`act`, `meets`, `borne`, `joined`, `stood`) only assembles instants, relations and goals from the inputs. The added `over: 0` and approach from `begin` state when the meeting starts and derive nothing from a body. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts` observes `arrives`, `lead`, an instant-ended hold, `load`, `friction`, `tolerance`, `until`, and the finding for two frames that cannot meet, and `AutoMovieMotionContact.manner.test.ts` covers the manner. The declaration case reads `lead`, `begin`, `end`, `closes`, `cord` and `except` on the relation. "a hold keeps the named joint base at a turn of %d while the tip stays on the table" plays `stance.joints` at two turns and reads both the joint value and the contact.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.rest

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

It is `hold` with `b` turned to face `a`, so it states one outcome: two sites resting normal to normal.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The only addition is the fixed face-to-face offset built by `facing`, a site convention that does not depend on a body. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts` observes a stance base, a falling cube landing with a stated speed, `load`, `friction`, `tolerance`, and the finding for an unreachable site, and `AutoMovieMotionContact.manner.test.ts` covers the manner. The declaration case reads `lead`, `begin`, `end`, `closes`, `cord` and `except` on the relation.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.bear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States that each listed pair of sites meets face to face over one interval, that the listed bodies stay balanced, and the pose wished at `contact`. Everything else about the posture is left open.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Ends, balanced bodies and pose are inputs. The builder maps each end to one relation and computes no support, weight or joint value. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts` observes a cube on a table, `root` and `joints` poses given to `bear`, a walker on four legs, a machine and the finding for a body that leans far beyond its feet, `AutoMovieMotionContact.arms.test.ts` observes `free` goals, and `AutoMovieMotionContact.manner.test.ts` covers the manner. The declaration cases read the join options of an entry of `ends` and a `named` pose.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.handOver

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States the giver and receiver contacts, their overlap and the optional hand-over `place` goal with authored `hold` directions and `tolerance` (`AutoMovieMotionContact.ts:163-204`, `internal/statement/placed.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Holders, times and the place are inputs. The builder orders `contact`, `parts` and `end` from the authored overlap and computes no trajectory. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts`, `AutoMovieMotionContact.arms.test.ts` and `AutoMovieMotionContact.bodies.test.ts` observe a gapless pass between arms and between hooks, `giver: null`, `place: null`, finite `lasts`, `overlap: 0`, letting go when `until` calls the act off, and the finding for a receiver out of reach, and `AutoMovieMotionContact.manner.test.ts` covers the manner. The declaration cases read the join options of both holders, `place.hold`, `place.tolerance` and a stated `stance`.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.slide

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States a kept contact whose second frame follows an authored way in the axes of the first, with the held and open directions given by the author.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The points and pace pass into one path statement through `led`. Nothing projects them onto the surface or times them. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts` observes a touch that wanders along a table, `way.round`, a non-free `way.attitude`, `load`, `friction` and `tolerance`, and `AutoMovieMotionContact.manner.test.ts` covers the manner. The declaration cases read the join options and a stated `stance`, and "a slide beyond the reach of the arm reports its missed path" reads the finding.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.roll

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States a surface contact with open turns unless `hold` states them, and an optional way. Rolling without slip follows from the `surfaces` relation and is solved by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

No radius, angle or speed is computed. The builder spreads the authored join over one relation and adds the path when a way is given. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts` observes a wheel turning by way over radius, finite `lasts`, a stated `hold` that lets it slip, `friction` and the finding for a way it cannot roll. "an unpushed wheel without a prescribed way rests on its table under gravity" plays `way: null`, and the declaration case reads the join options. Broken: the signed manner case of both directions, changed in `f1e32226e27`, has no completed run yet.

- satisfied: false

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.press

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States one end touching an authored list of sites in order, each with its own arrival and stay, with authored clearance, force and held directions.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each pair of instants chains on the one before it from authored times. The index only names statements. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts` observes three places touched and left in turn by one arm, a stated `force`, an absent `hold`, `when` given as a beat, a hand with digits, and the finding for a place that cannot be reached in time. `AutoMovieMotionContact.manner.test.ts` verifies under a manner that one seed repeats, another seed differs, required events hold and statements outside `of` stay unchanged.

- satisfied: true

# src/primitives/contact/AutoMovieMotionContact.ts#AutoMovieMotionContact.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

States a kept contact and the authored values of one joint of the thing in order, with their times and pace. No force is claimed.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each value becomes one instant and one key. The end follows the joint because the relation holds it, not because the builder computes its path. `act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

`AutoMovieMotionContact.test.ts` observes a door hinge, a slider axis joint, `even` and `eased` paces, absent `arrives`, finite and `null` `lasts`, and the finding for a value the arm cannot follow, and `AutoMovieMotionContact.manner.test.ts` covers the manner. The declaration cases read the join options and a stated `stance`.

- satisfied: true
