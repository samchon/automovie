# src/primitives/human/authoring/state/AutoMovieMotionHumanSecondarySway.ts#AutoMovieMotionHumanSecondarySway.turns

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Turns of the body are declared as attitudes, each with an optional rock that dies out while the turn is held. The outcome is a body that stops short, which is what sets loose things swinging. The function names no garment and no hair: those follow from their own declarations in the physics of the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The first rock, the number of rocks and the share that the next one keeps pass unchanged into the `repeat` of an added pose. The dying curve itself is evaluated by the compiler. The function only renames the author's fields and leaves out what is absent. The turns go through `attitudes`, which finds the hands that stay up between two; the `@todo` there waits for attitudes that the compiler blends.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite `AutoMovieMotionHumanSecondarySway.test.ts` turns the head to the left and then to the right on two bodies, twice each. It asks for the order of the turns, the stated angle on arrival and on leaving, a head beyond that angle in the first rock and an untwisted head at the end. A turn that also sends a hand past the arm must be refused on that arm.

- satisfied: true

# src/primitives/human/authoring/state/AutoMovieMotionHumanSecondarySway.ts#AutoMovieMotionHumanSecondarySway.gusts

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Gusts are the moments of a carriage over a stated length: a lean toward the wind's side and, where the author wants one, a hand that shelters the face or keeps the hat. The outcome is a body that answers a wind. The wind that moves cloth belongs to the scene and is not declared here. An azimuth other than 0 and 180 is refused today; the `@todo` at `IGust.lean` waits for a trunk that leans toward any side.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The degrees and the azimuth of each lean are the author's and reach the trunk's `lean` as they are. The function passes the gusts on under another name and computes neither a force nor a counterbalance. The gusts are sorted into one clock by `carriedAttitude`, whose `@todo` waits for consecutive attitudes that the compiler blends.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The suite plays a gust from ahead and one from behind on two bodies, twice each. It asks for the instants in order, a neck that moves at least three centimetres into the wind and one that ends where it began. A further gust from the left, with the palm on the crown, asks the same to the side and stays red until the engine leans a trunk sideways. A hand sent past the arm in a gust must be refused on that arm.

- satisfied: false
