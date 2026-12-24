# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.show

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One goal for each named joint over a time. The compiler joins them to what else the body does.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Joints, values, spreads, seconds and approach are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Two joints reach their values and keep them for the stated time. A joint outside its range is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.play

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One list of keys at moments that follow each other.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Values, seconds, pace, symmetry and rank are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three postures come at their seconds, and a joint that one of them leaves out goes on across it. A symmetry is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.groove

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Bases in one cycle, one for each voice, below every contact and wish.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Voices, values, phases, period and number of passes are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Three passes are equal and reach their value in the middle. Two voices, and feet that stand while the body moves, are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.layOver

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

One addition over whatever the body does.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Targets, law, size, ramp and seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

A wave lies over a resting joint and leaves with its end. Its yielding to a contact is not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
