# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.prepare

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The written motion, the asked bodies, the second and the side decide a state. `prepareStagedMotion.ts` sorts curves by their times and cuts the time at placements, orders and relations. `playMoment.ts` evaluates the curves, places each root in its holder and hands the values to the sweep over the tree. `placeLoose.ts` reads the stored points of a loose part by the number of the part. None of them reads an id or knows what a link is for.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- One search serves all curves with equal times, by Cocos Engine, `keys-shared-curves.ts`, named at `locatePiece`. Its tolerance between times is left out.
- A sample is a function of its time, by ozz-animation, `sampling_job.cc`, named at `playMoment`. Its memory of the last sample is left out.
- The turning speed follows from a quaternion and its rate by Drake, `piecewise_quaternion.cc`, named at `placeRoot`, with a formula that also holds for a quaternion whose length is not 1.
- A curve that repeats is its first pass at a second that is earlier by whole periods, with the rise of each pass added. A stored loose part follows between two steps the cubic through both places and both speeds, which its type states.

The service has no constant, no tolerance and no limit that could end its work. Its one division is by the length of a quaternion, which the check of the form keeps at 0.5 or more.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionPlaying.test.ts` plays an excavator, a horse, a person and a slab that hold each other, on drawn curves with times of their own. It compares values and rates with their polynomials from both sides of each knot, velocities with the slopes of the frames, and the place of a held body with its curve three holders deep. A wheel that rolls has a lowest point at rest and a highest one at twice its speed. A curve of 30 passes is compared with the one that is written out. The points of a cloth and a cord are compared with the movement that was stored, in the world and in two links, and a cloth that was cut is entered in the middle. Further tests change the order of reading, choose bodies, begin and end a body and a relation, play a motion without length and scale all lengths by 0.01 and 100. The refusals are those of the check of the form and a number of a body that the motion does not have.

Unproven: the tests of curves that repeat and of loose parts were never run, and those that play written stagings were not run since the reading and the cut of phases have bodies. Repair: run the file.

- satisfied: false

# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.state

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The written motion, the second and the side decide the state. `readMotionState.ts` takes every body from the player, the place of a held root and the numbers of a relation from their curves, and what holds from the placements and relations of the motion. It reads an id only to hand it on, and knows neither what a body is nor why another motion goes on from there.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

It is the reading of `prepare` at one second, with the methods that are named there, and a copy of the values of single curves. The speed of a loose point in a link is that of a point on a moving body, `v + w x r + u`, stated at `placeLoose`. No number is chosen here. Its one division is by the length of a quaternion, which the check of the form keeps at 0.5 or more.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionPlaying.test.ts` takes the state of an excavator, a dressed rig, a person and a wheel that hold each other, at an event from both sides, between events and at both ends. The bodies are compared with a reading, the place in a holder with its curve and, laid in the holder's frame, with the root in the world, and share, point, force and moment with their polynomials. Two motions that part later give equal states. A second outside gives that of the nearest end and is told, and so is a holder whose relation does not hold.

Unproven: the test was never run. Repair: run the file.

- satisfied: false
