# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.base

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`act` groups the author's start and optional cut with a single public keyed base. Each `after` declaration places the supplied interval after its predecessor. The root starts at the identity in its local frame. Root and joint keys then reference the same labelled instants, with their transforms and values unchanged. The last instant names the end. Neither the primitive nor the statement helpers add durations, sample curves or solve poses.

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.show

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares joint values that a body comes to and keeps, such as a raised brow or a bent arm. Each bend of the author becomes one public goal on its coordinate through `valued`, with equal lower and upper bounds, the authored spread and the authored rank. The compiler decides how the joint comes there and which wish wins.

`meets` names `arrival` after `begin` and `end` after `arrival`. `keeping` gives a moment for a literal stay of zero and an interval otherwise. The interval of a deferred stay carries the rule for coincident ends.

The approach starts at `begin` unless the author names another start. One approach serves all bends, so `sharedApproach` names each deferred field of it. Its loops copy the listed parts and evaluate none. A value outside the range of a joint is declared as given.

`Gesture`, `Handling`, `Social`, `Touch`, `Shooting` and other templates state their joint wishes with it. The spread, the miss at a joint limit and a stay that resolves to zero are cases in `AutoMovieMotionPosture.playing.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.play

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares joint keys that a body goes through once. The author gives the body, the values of each key, the time from the key before, the pace and the optional symmetry, tolerance and rank. The result is one public `keys` statement whose times are named instants.

`key0` counts from `begin` and every later key from the one before through `comes`. `end` is at the last key. The statement refers to these names, so a key moved by the compiler takes its values along. The function holds no curve, slope or value between keys.

A symmetry is passed on as data, and the compiler mirrors the values. `Expression`, `Pistol`, `Reaction`, `Sign` and `Animal` use it. The keys, their pace and the mirrored values are cases in `AutoMovieMotionPosture.test.ts` and `AutoMovieMotionPosture.playing.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.groove

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares joints that repeat a figure in every pass. Each voice is a member of one public `cycle` with its own phase and symmetries, and its keys form a `base` over the pass. The author gives the shares, the values, the pace, the period and the number of passes.

`shareOf` states a key as a `between` reference on the edges of `pass`. An authored total `of` stays on the reference even for a share of zero, so an invalid total is found by the compiler. A deferred share or total is named by the order of its key and drawn once per pass.

`end` refers to the end of the cycle. No pass is unrolled and no phase is added to a share here. `Expression` and the staged grooves in `grooves.ts`, `careCases.ts` and `oculomotorCases.ts` use it. The mirrored seam, the voice out of range and the total of a first key, valid and invalid, are cases in `AutoMovieMotionPosture.playing.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.layOver

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares a movement that is added to whatever else a body does, such as breathing, a tremor or a wave of the tail. The author gives the targets with their factors and delays, the law, its size, the ramp and anything it follows. They become the fields of one public `addition` from `begin` to `end`.

The law is data: a wave, a noise or keys with their parameters. The function does not evaluate it at any time, and it does not add its value to a pose. `lasts` names the end or leaves the interval open.

`Aquatic`, `Striking`, `Gesture`, `Exchange`, `Trail`, `Touch`, `Face`, `Animal` and `Travel.go` lay their rhythms over other motion with it. `AutoMovieMotionPosture.test.ts` covers the laws, the ramps and the delays. It has not run on this revision, and independent review is outstanding.

- satisfied: true

# src/primitives/pose/AutoMovieMotionPosture.ts#AutoMovieMotionPosture.follow

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Declares joints that follow others by the couplings of a place, such as a rod that goes with a wheel. The author passes the couplings and says which body and coordinate each of their joints means. Both lists stand unchanged in the public `bindings` of the group, with the interval from `begin` to `end`.

The compiler reads the coupling tables and finds a joint that has no member. This function writes no statement of its own beside the clock. It neither checks the names nor evaluates a table.

`conveyanceCases.ts` drives the linked parts of its vehicles with it. The table coupling, the missing member and the value out of range are cases in `AutoMovieMotionPosture.bindings.test.ts`. They have not run on this revision, and independent review is outstanding.

- satisfied: true
