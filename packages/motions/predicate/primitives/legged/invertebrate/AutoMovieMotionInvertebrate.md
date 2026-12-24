# src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.alternating

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Two sets of feet take turns. When each foot leaves and lands, and its path, follow in the compiler from the shares.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Half a stride of bearing and of delay is what taking turns means. The number of pairs is the author's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Bodies of one, two and five pairs are read. Every foot has to land half a stride from its partner and from its neighbours, and a foot named twice is refused.

- satisfied: true

# src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.insectTripod

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Three feet land at the start of a stride and three at its middle. The path of each foot is the compiler's.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `alternating` with three pairs. The grouping into two sets is what a tripod gait is.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At two frequencies the outer feet of one side land with the middle one of the other, half a stride before the rest, and a foot named twice is refused.

- satisfied: true

# src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.insectWings

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Kind and amplitude of a wing stroke are given for mirrored wings. The angles at a second are evaluated later.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A full duty stands in when the author gives none.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At two amplitudes and frequencies the bee's wings sweep more than half of the amplitude and never past it, mirrored, and repeat every beat. A stroke past the joint is refused.

- satisfied: true

# src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.myriapodTravel

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Segments follow the head along a path and the pairs step in a wave. Where each segment lies on the path is computed from the lengths. The lengths and gaps are stated though the model has them; the `@todo` at `myriapodTravel` waits for a trail that reads them.

- satisfied: false

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The segments' lengths are not summed here.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

With two and with four segments each one stays its own distance behind the one ahead, every pair lands its lag after the pair behind, and a segment of no length is refused.

- satisfied: true

# src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.spiderTetrapod

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Two groups of four feet alternate. The legs are moved by the stride's law.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls `alternating` with four pairs, and the groups are the author's feet.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

At two frequencies every other foot around the body lands half a stride before the rest, and a negative frequency is refused.

- satisfied: true

# src/primitives/legged/invertebrate/AutoMovieMotionInvertebrate.ts#AutoMovieMotionInvertebrate.wormUndulation

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A wave runs along the worm's chain, as the snake's does. The bending at each joint is evaluated by the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The worm calls the snake's own primitive.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Worms of two sizes wind to one side and half a period later as far to the other, in proportion to their length and along the ground, and a negative frequency is refused.

- satisfied: true
