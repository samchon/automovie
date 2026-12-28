# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.give

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`give` returns one act that gives the sign and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`times` (`arrives`, `count`, `cycle`, `keep`, `lasts`, `back`) is a required authored input of `IGive`; the builder fills no default timing values. Lowering uniform periodic cycles (`count > 1`) into `AutoMovieMotionReach.repeat` / `AutoMovieMotionPassage.repeat` is a structural lowering that `AutoMovieMotionSign.test.ts` checks. Broken: the builder expands one stroke for each pass and accumulates the share that is left of each pose, compares stroke counts to expand kept fingers, and compares pass counts to pick the oscillating keys (`strokesOf`, `keptShapes`, `periodicHand` and `bent` in `AutoMovieMotionSign.ts:424-805`). With `keep` other than 1, each return copies the factor list, so the keys of one bend hold a number of factors that grows with the square of `passes`. Repair: a general hold-until-replaced law for keys.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSign.test.ts` reads from the declaration the passes of a sign that repeats, how it fades, the shares of a face and of the digits that stay, the mirrored hand and the way home of both. `AutoMovieMotionSign.bodies.test.ts` plays `give` with eye aim and face replacement, and `AutoMovieMotionExpressive.manner.test.ts` plays `give` under a manner with two seeds, two skill table values, outside-id preservation, and hand rise/return checks.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.phrase

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`phrase` returns one act of signs in turn and the way home.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every entry of `IPhrase.signs` supplies complete authored `times` (`arrives`, `count`, `cycle`, `keep`, `lasts`, `back`), with no hidden timing defaults. Broken: the builder gathers the joints of all signs and accumulates the share that is left of each pose (`strokesOf`, `keptShapes` and `bent` in `AutoMovieMotionSign.ts:579-805`). Repair: a general hold-until-replaced law for keys.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSign.test.ts` reads from the declaration that the signs come one after the other and that only a sign with a hand moves one. `AutoMovieMotionSign.bodies.test.ts` plays a three-sign phrase with a nod and return, and `AutoMovieMotionExpressive.manner.test.ts` plays `phrase` under a manner with two seeds, two skill table values, outside-id preservation, and height/return checks. "a phrase keeps both eyes on its target while only its first sign smiles" reads `toward` and a sign's `face` from the declaration.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.point

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`point` returns one act that points with the hand, looks along it and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`with`, `arrives`, `lasts`, `back`, and `within` (`aim` and `palmUp` tolerances) are required authored inputs of `IPoint`; no default pointing part, durations, or angular tolerances remain.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSign.test.ts` reads from the declaration which end each of the four ways aims at the place, and how the open palm is turned. "the hand comes up to point with the … and goes back" in `AutoMovieMotionSign.bodies.test.ts` plays all four ways: every aim within the stated degrees, the seconds of the beats, the raised hand, its way home and no leap at a join. `AutoMovieMotionExpressive.manner.test.ts` plays `point` under a manner with two seeds, two skill table values, outside-id preservation, and aim/return checks. "point and a single size return to the stated palms unless asked to stay" reads `stood` from the way home.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionSign.ts#AutoMovieMotionSign.size

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`size` returns one act that shows a length between both palms and goes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`fingers`, `arrives`, `lasts`, `back`, `place` (`up` and `ahead` arm shares), and `to.arrives` (when changing size) are required authored inputs of `ISize`; no default hand shape, durations, or palm placement remain.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSign.test.ts` reads from the declaration that each palm is half of the stated metres beside the chest, and that a second size follows without a rest. "the palms stand as far apart as the size that is shown, and then as the next one" in `AutoMovieMotionSign.bodies.test.ts` plays both sizes: the metres between the palms, the seconds of the beats, both hands home and no leap at a join. `AutoMovieMotionExpressive.manner.test.ts` plays `size` under a manner with two seeds, two skill table values, outside-id preservation, and palm spacing/return checks. "point and a single size return to the stated palms unless asked to stay" reads one size without `to`, `stood` and `back: null`, and `ISize` omits `palmUp`.

- satisfied: true
