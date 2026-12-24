# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.swim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Passage.repeat` moves the limbs in every pass, `Force.immerse` surrounds the bodies with the water that the author gives, and a path leads the swimmer where the author states one.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The bodies, the parts with their phases, positions and joints, the period, the count, the water and the way are parameters. No stroke is named in the code.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A joint comes to its value in every pass while a block goes its way, and the act ends with the last pass. The water, a way that the strokes alone give and parts with a phase are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/activity/sport/AutoMovieMotionAquatic.ts#AutoMovieMotionAquatic.treadWater

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Posture.groove` holds the mean of each joint over the cycles, one `Posture.layOver` for each moving joint lays its sines over it, and `Force.immerse` surrounds the swimmer with the water that the author gives. An optional wish keeps one frame where the author wants it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The period, the limbs, their shares of the cycle and the curve of each joint are parameters, and none has a default. The template adds the share by which a limb is ahead to the phase of each sine and applies the sign of a coordinate.

The measured cycle, kick and scull stand beside it as published data with their sources. A caller hands them over or states other curves for another body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The tests ask for the cycle at three statures, for knees that bend in opposite phases, for elbows at the measured turns and for a rig whose coordinates grow the other way. The water and the frame that stays are not tested. The tests are written and were never run, because no staging of an act is played before the whole engine stands. Run them in CI, then judge this section again.

- satisfied: false
