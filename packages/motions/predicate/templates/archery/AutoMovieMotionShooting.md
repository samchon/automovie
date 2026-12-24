# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.drawBow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A relation joins each drawing end to the string, `Reach.bring` or `Contact.rest` brings the ends to their anchors, `Reach.bring` raises further ends, and `Reach.look` points what aims.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ends, the anchors, the raised ends, what aims, the seconds, the moment at which the string is let go and the stance are parameters. How far the string comes follows from the anchors and the weapon. No anchor of a style and no weapon is named in the code.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

An arm takes a string, draws it to its anchor and keeps it there, while a second arm stays raised. An anchor on a surface, an aim, and a string that two ends draw are not tested here. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/archery/AutoMovieMotionShooting.ts#AutoMovieMotionShooting.shoot

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.drive` moves the trigger, `Posture.show` runs the joints that send the shot off and those that go on afterwards, a relation holds the shot until it leaves, `Strike.send` states its speed or its place, `Force.jolt` adds a momentum of what is not shown, and `Reach.bring` keeps the sights and leads the ends back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The trigger with its values, the seconds, the joints, the shots, their speeds or places, the further momentum, the returns and the stance are parameters. A charge is the speed with which a relation ends, so the kick follows from the masses. No weapon is named in the code, and no muzzle speed or lock time stands in it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A string sends a block off with the speed of an even push, a charge shares its momentum between a block and a heavier weapon, and a member pulls a lever while nothing leaves and a second arm comes back. A shot that reaches a place, a momentum of what is not shown, and sights that are kept are not tested here. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
