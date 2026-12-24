# src/services/AutoMovieKinematicsFramePlaying.ts#AutoMovieKinematicsFramePlaying.prepare

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The written motion, the asked frames, the second and the side decide a place. `prepareFrames.ts` finds what the names in a frame mean, by the reader of names that serves stagings too. `markChains.ts` follows each frame down to its links and up through what holds them. `followFrames.ts` evaluates these links alone and hands them to the one reader of frames, and `trackLoose.ts` adds the points of a loose part that a site needs. An id is compared with ids of the motion and has no other meaning.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Only the links between an asked one and its root are computed, by ozz-animation, `local_to_model_job.cc`, which updates a part of a tree. It is named at `markChains`.
- What each kind of frame is and how it moves is told by `AutoMovieKinematicsFrameReading.place`. A frame that stays from another moment is read there once.
- A site on a sheet or a volume has the attitude nearest to how the points around it moved, by the shape matching of Müller, Heidelberger, Teschner and Gross, named at `placeLooseSite` in the geometry package. The turning speed of that attitude is an own derivation, stated at `turningSpeedOfFit`: the remainder of the nearest rotation is symmetric at every second. A cord tells its direction and not its twist, so a site on it takes the least turn.

Two constants stand in the geometry package. `APART` is 1e-9 of the greatest singular value: below it two attitudes are as near as each other. `UNSETTLED` is 1e-6, the size below which the direction of a cord is opposite to the one at rest and the least turn has no axis. Both are shares and hold for every size. In both cases the frame has no place at that second and the answer is `null`. No step has a limit that could end its work.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsFramePlaying.test.ts` compares each link and site of an excavator, a horse, a person, a slab and a chain of 40 links with the state of the whole body, in place and speed, from both sides of each change. On four lamps with a slide and a ball it compares the speed of each kind of frame with the slope of its place and attitude. Further tests keep frames from nine moments, let a body come late, weigh a body with what it carries, and move a cloth and a cord in a link and in the world, whole and cut in two. A lamp that aims at the middle of a plank turns with the derivative of the arc tangent. Seconds in any order, in a batch and from two readers give the same bits. `markChains.test.ts` counts the links that are asked for.

Each refusal is shown with the field that causes it: a name or a moment that the motion does not have, a frame that only a base has, and a drawn deviation, a shift by a coordinate and a later pass, which belong to a statement and not to a reader.

Unproven: no test of this file was run since the body was written. Repair: run the file.

- satisfied: false
