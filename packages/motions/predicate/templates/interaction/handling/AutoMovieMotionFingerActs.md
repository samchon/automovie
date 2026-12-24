# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.text

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Handling.play` states the taps, and `Reach.bring` leads the thing or a wrist to its place and the ends back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The ends, the keys, the seconds and the places are parameters. Nothing here chooses an end for a key.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A pad that another arm holds is brought near and stays there, and both taps meet it where it then is. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.turnPage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.drive` moves the hinge of the leaf with the holder on its edge, and `Reach.bring` leads the holder back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The edge, the hinge, the angle, the pace, the stance and the seconds are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A leaf is turned by 170 degrees with the holder on its edge until then. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.dealCard

## @evidence .agents/skills/contracts/templates.md#primitive-composition

It is `Handling.putDown` under the name of the act.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every parameter is that of `Handling.putDown`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A card lies on its mark after the holder has let go. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.countMoney

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Handling.putDown` for each piece, each from the end of the one before.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The pieces with their grips, places and seconds are parameters. The template only puts them in a row.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two pieces of two holders land one after the other, and each has its moment. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionFingerActs.ts#AutoMovieMotionFingerActs.regrasp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`Contact.slide` leads the thing within the grip that it has, or `Contact.handOver` gives it another grip of the holder and `Posture.show` closes the members behind it.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Grips, open directions, way, stance, seconds and values are parameters.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A piece slides along its holder and is then taken by another one without a gap. Two grips of one holder and the closing members are not tested. The test is written and was never run, because no staging of an act is played before the whole engine stands. Run it in CI, then judge this section again.

- satisfied: false
