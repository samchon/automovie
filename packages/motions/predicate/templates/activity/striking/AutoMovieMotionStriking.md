# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.blow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Strike.strike` or `Strike.swing` winds up and leads the end to the target, `Passage.course` leads the body over its contacts and through its turns, and `Reach.bring` holds other ends up and leads the ends back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The end, the target, the speed and its direction, the windup, the seconds, the law, the grips, the way of the body, the raised ends, the returns and the stance are parameters. No technique, weapon or part of a body is named in the code, and no measured speed or time stands in it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

An arm winds up, meets a point with the stated speed and comes back, while the end of a second arm stays where it is held up. A held thing, a way of the body with a turn or a flight, and a touch that stops the blow are not tested here. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.guard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Reach.bring` raises each end and keeps it at its target, `Passage.course` sets the feet, `Reach.look` points what watches, and `Posture.layOver` lays the swaying over it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ends and their targets, the seconds, the way of the body, the movements that lie over it, the looks and the stance are parameters. No guard is named in the code, and no place that fits one body stands in it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A beat of the way gives the moment at which the guard is taken, and the end then follows a moving block until the act ends. Contacts of the way, looks and movements that lie over the guard are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionStriking.ts#AutoMovieMotionStriking.defend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Reach.bring` leads each end into the way of the attack or out of it and back, and `Passage.course` leads the body.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The time of reading, the ends and their targets, the moment of the attack, the seconds, the way of the body, the returns and the stance are parameters. Whether the attack is stopped is left to the law of the blow.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

An end stays where it is until the attack is read, is at its place before the blow comes and after it, and goes back. A defence that comes too late, a target that moves with what strikes and a blow that is stopped are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
