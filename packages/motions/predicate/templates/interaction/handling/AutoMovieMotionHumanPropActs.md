# src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.release

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.prepareLaunch` that inherits the hand's velocity, or one `Custody.loose` of a launcher, or both.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the prop, the launch and both lengths are parameters. The compiler computes the flight.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `release-held-ball` asks for a grip at the start, for an empty hand at the end and for a ball that falls after `open`. The speed of a launcher is asked by the test beside the file.

# src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.pushPull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.push` of the load at two handles, over the entered standing base or over a `Base.travel` along its way.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The load, the force, the way, the steps and the lengths are parameters, and `FORCES` holds measured choices with their source. Omitted handles are the sites `left` and `right`.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

No feature case plays it. The capture cases of `pushPullCases.ts` show it, and the tests beside the file ask for a press that keeps the feet and for a pull on a backward route. A case has to ask for a load that moves with the hands.
