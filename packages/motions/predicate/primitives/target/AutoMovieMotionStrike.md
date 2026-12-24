# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A base for each joint that carries the blow, or one goal at a turning place; one goal at the target; a wish for the speed along one line; and the meeting of both groups. The compiler finds what the author leaves open and what the meeting does.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Turning points, starts, shares, peaks, seconds, speed, stance and law are parameters. Each base takes over from the pose before until its first key, which it names as a moment. The law has no default.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At two lengths each joint is at its turn at its own second and the target is met; with a turning place the end passes both and has its speed, and nothing moves before the act. A joint with an early peak is ahead of one with a late one. The laws other than `pass`, the stance and a missed speed are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

`strike` with the relations that hold the thing.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The grips and their end are parameters. Nothing is said about how a tool lies in a grip.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A held block stays in its grip and is met at the target. A grip with two ends is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.launch

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

The relations that hold the thing up to the release, the movement to it as for a blow, and one goal on the free thing: its speed or a later place. The compiler finds the flight and the speed at the release.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Grips, windup, seconds and what is wanted of the flight are parameters. Speed and place cannot both be stated.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A thrown block is in the grip at the release, at its place at the arrival, and between them on the parabola of its weight. A stated speed is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.send

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One goal on a thing that nothing leads after a touch: its speed at the touch or a later place. The compiler finds the flight and the speed of what strikes.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The touch, the thing and what is wanted of its flight are parameters. Speed and place cannot both be stated.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A block lies on a post until an end strikes it, and then flies with the stated speed under its weight. A later place is tested with `AutoMovieMotionSport.implementHit`. A turning speed is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/target/AutoMovieMotionStrike.ts#AutoMovieMotionStrike.outcomes

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One event, one choice at it and the statements of the author in each case. The compiler finds what touches first.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Cases, order, latest moment and answers are parameters. The condition `late` only marks that the latest moment has come.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The same act touches or misses by the place of one block, the answer differs, and the motion before the touch is equal. Two touches at one moment are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
