# src/templates/expression/expressive/AutoMovieMotionBow.ts#AutoMovieMotionBow.bow

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`bow` returns one course in which the body stands, leans over the hips, stays and rises over feet that stay.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`still` and `tolerance` are required authored inputs of `IBow`; the centre of mass stays over its base so the compiler solves the hip counterbalance.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`, verified by `src/internal/statement/labelled.test.ts` and `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionBow.test.ts` reads from the declaration that both feet stay, by how many degrees the trunk leans and that the weight stays where it was. "a bow leans the trunk over feet that stay, and brings it upright again" in `AutoMovieMotionBow.bodies.test.ts` plays the whole bow of a person: the seconds of every beat, the stated lean at `low` and `left`, both soles in their places, the upright trunk at the end and the hips and the chest without a leap at each join. `AutoMovieMotionBow.manner.test.ts` plays `bow` under a manner with two seeds, two skill table values, outside-id preservation, lean and planted-sole checks. "a bow measures all four supports and the trunk from the declared stand" reads in the declaration that a stated `stood` is the moment at which the supports and the trunk axis are held.

- satisfied: true

# src/templates/expression/expressive/AutoMovieMotionBow.ts#AutoMovieMotionBow.curtsy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`curtsy` returns one course in which a foot goes behind, the hips sink and rise and the foot comes back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`still`, `back`, `across`, and `settles` are required authored inputs of `ICurtsy`; the builder supplies no default durations or foot offsets.

`act` puts the moments and statements into one labelled group and changes none of them (`src/internal/statement/act.ts`). The compiler reads a caller's name in the caller's scope.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionBow.test.ts` reads from the declaration that the foot behind bears on its toes while the hips are low, and that it comes home. "a curtsy sinks over a foot behind, and brings that foot home" in `AutoMovieMotionBow.bodies.test.ts` plays the whole curtsy of a person. It is green in CI on `34c2cd1e2b1` and red on the engine since then: at `placed` a knee and the toes miss their greatest acceleration, and the support is missed until 0.1 s. The case still failed in CI job 161700063547 on `b21a7ccde6f`.

- satisfied: false
