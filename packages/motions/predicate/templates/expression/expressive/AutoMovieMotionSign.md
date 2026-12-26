# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`give` returns one act that gives the sign and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`times` (`arrives`, `count`, `cycle`, `keep`, `lasts`, `back`) is a required authored input of `IGive` (`AutoMovieMotionSign.ts:55-86,368-378`); the builder fills no default timing values. Lowering uniform periodic cycles (`count > 1`) into `AutoMovieMotionReach.repeat` / `AutoMovieMotionPassage.repeat` is a lossless structural lowering locked by `AutoMovieMotionSign.test.ts:105-212`.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSign.test.ts` reads from the declaration the passes of a sign that repeats, how it fades, the shares of a face and of the digits that stay, the mirrored hand and the way home of both. No small case plays a sign.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.phrase

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`phrase` returns one act of signs in turn and the way home.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every entry of `IPhrase.signs` supplies complete authored `times` (`arrives`, `count`, `cycle`, `keep`, `lasts`, `back`) (`AutoMovieMotionSign.ts:55-115,368-378`), with no hidden timing defaults.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSign.test.ts` reads from the declaration that the signs come one after the other and that only a sign with a hand moves one. No small case plays a phrase.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.point

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`point` returns one act that points with the hand, looks along it and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`with`, `arrives`, `lasts`, `back`, and `within` (`aim` and `palmUp` tolerances) are required authored inputs of `IPoint` (`AutoMovieMotionSign.ts:127-166`); no default pointing part, durations, or angular tolerances remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSign.test.ts` reads from the declaration which end each of the four ways aims at the place, and how the open palm is turned. No small case plays a pointing hand.

- satisfied: false

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.size

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`size` returns one act that shows a length between both palms and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`fingers`, `arrives`, `lasts`, `back`, `place` (`up` and `ahead` arm shares), and `to.arrives` (when changing size) are required authored inputs of `ISize` (`AutoMovieMotionSign.ts:169-203`); no default hand shape, durations, or palm placement remain.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSign.test.ts` reads from the declaration that each palm is half of the stated metres beside the chest, and that a second size follows without a rest. No small case plays a size.

- satisfied: false
