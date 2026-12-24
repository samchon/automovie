# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.follow

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The relation names both frames, and their sites say which surface is round and about which axis it rolls. `seePair.ts` finds the round side, `rollingRates.ts` adds the turn that its way asks, and `findSpin.ts` finds the coordinate that gives it by comparing axes. A wheel, a ball, a barrel and a box that tips over its edges take the same steps. Ids are read for the names in a finding alone.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The slip and the turn are the sums of their rates over the time, taken by the step of Runge and Kutta of fourth order with step doubling, a method known by its rule. The rate of the turn is the least one that stops the point of touch along the way of rolling, derived beside `rollingRates`. A part is halved until one step and two half steps agree within its share of a quarter of the tolerance of a distance. The seconds at which the curves of either chain have a knot cut the time, because the rates are not smooth there.

Constants: an axis that stands upright on the plane within 10⁻¹² of the arm carries no point along it. Two axes closer than 10⁻⁹ are one. No constant is a size of a body.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsSurfaceRolling.test.ts` follows cylinders, balls and a cube over a ground, as first and as second side. Expected from closed forms are the turn of wheels with radii from 0.01 to 3 metres, a way that stops and returns, a ball that turns a corner, the quarter turns of a cube, and a site beside the middle of its ball. A wheel on a curved way is compared with Simpson's sum, and a slip with `AutoMovieKinematicsMotionMeasuring`.

Not calculated: two round surfaces, and a round surface on a loose part. Both are named in the answer, whose value is then `null`.

Unproven: the tests are written and were not run yet. Repair: run them.

- satisfied: false
