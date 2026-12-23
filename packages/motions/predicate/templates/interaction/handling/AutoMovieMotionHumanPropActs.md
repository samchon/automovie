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

The cases `push-pull-push`, `push-pull-pull` and `push-pull-drag` ask for a sled that goes the stated way as far as the body, for both hands on its posts meanwhile and off them at the end. `push-pull-press` asks for open palms on the posts for the stated seconds, and for a sled and feet that stay. All four ask for a trunk that leans against the stated force, which the template does not declare. No case states a blend.

- satisfied: false
