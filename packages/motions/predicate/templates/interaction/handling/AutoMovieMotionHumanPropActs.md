# src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.release

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.prepareLaunch` that inherits the hand's velocity, or one `Custody.loose` of a launcher, or both.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The hand, the prop, the launch and both lengths are parameters. The compiler computes the flight.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The case `release-held-ball` checks a grip at the start, an empty hand at the end and a ball that falls after `open`. `release-launched-arrow` checks an arrow that stays until the hand opens and then goes along its own line at the stated speed. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false

# src/templates/interaction/handling/AutoMovieMotionHumanPropActs.ts#AutoMovieMotionHumanPropActs.pushPull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

One `Custody.push` of the load at two handles and one `Trunk.lean` against the stated force, over the entered standing base or over a `Base.travel` along the way.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The load, the force, the way, the steps and the lengths are parameters, and `FORCES` holds measured choices with their source. The compiler leans the body by the force to its own weight. Omitted handles are the sites `left` and `right`, as the description says. Broken: the lean takes the force at the height of the middle of the body, not at the handles, and the author has to know how short and how slow the steps before a heavy load are. Repair: steps and a lean that follow from the force on the hands, which the engine lacks; the `@todo` at the function names it.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The cases `push-pull-push`, `push-pull-pull`, `push-pull-drag` and `push-pull-heavy` check a sled that goes the stated way as far as the body, both hands on its posts meanwhile and off them at the end. `push-pull-press` checks open palms on the posts for the stated seconds, and a sled and feet that stay. All five check a trunk that leans against the stated force, further against a greater one. `push-pull-press-cut` lets another act begin halfway through the recovery, and checks a trunk that still leans at the cut, does not jump in the next frame and is upright after the stated blend. `-refused` checks that the same cut is refused while the palms bear. Unproven: they are written, not run. Repair: run them when the engine is finished.

- satisfied: false
