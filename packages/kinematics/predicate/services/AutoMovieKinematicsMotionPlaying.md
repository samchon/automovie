# src/services/AutoMovieKinematicsMotionPlaying.ts#AutoMovieKinematicsMotionPlaying.prepare

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The written motion, the asked bodies, the second and the side decide a state. `prepareStagedMotion.ts` sorts curves by their times and cuts the time at placements, orders and relations. `readStagedMotion.ts` evaluates the curves, places each root in its holder and hands the values to the sweep over the tree. None of them reads an id or knows what a link is for.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- One search serves all curves with equal times, by Cocos Engine, `keys-shared-curves.ts`, named at `locatePiece`. Its tolerance between times is left out.
- A sample is a function of its time, by ozz-animation, `sampling_job.cc`, named at `readStagedMotion`. Its memory of the last sample is left out.
- The turning speed follows from a quaternion and its rate by Drake, `piecewise_quaternion.cc`, named at `placeRoot`, with a formula that also holds for a quaternion whose length is not 1.

The service has no constant, no tolerance and no limit that could end its work. Its one division is by the length of a quaternion, which the check of the form keeps at 0.5 or more.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionPlaying.test.ts` plays an excavator, a horse, a person and a slab that hold each other, on drawn curves with times of their own. It compares values and rates with their polynomials from both sides of each knot, velocities with the slopes of the frames, and the place of a held body with its curve three holders deep. A wheel that rolls has a lowest point at rest and a highest one at twice its speed. Further tests change the order of reading, choose bodies, begin and end a body and a relation, play a motion without length and scale all lengths by 0.01 and 100. The refusals are those of the check of the form and a number of a body that the motion does not have.

Unproven: four tests play written stagings and need `AutoMovieKinematicsStagingReading.read` and `AutoMovieKinematicsPhaseCut.cut`, whose bodies are missing. Loose parts and curves that repeat are not played yet, as `findUnsupported.ts` says. Repair: write those bodies and run the tests.

- satisfied: false
