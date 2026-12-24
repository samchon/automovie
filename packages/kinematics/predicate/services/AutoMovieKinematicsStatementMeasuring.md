# src/services/AutoMovieKinematicsStatementMeasuring.ts#AutoMovieKinematicsStatementMeasuring.measure

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The statement decides which numbers are asked, its resolved frames decide between what, and the pose decides their values. `askStatement` branches over the kinds of statements and of measures, and `moveFrameColumns` over the kinds of frames. Bodies, links and coordinates are read by number. Ids are read for the text of a refusal and for the name of a row alone.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Two frames are compared by the place of one in the axes of the other and by the rotation vector between them, with the inverse left Jacobian as its derivative. That is the method of the task for relative frames of mink (Apache-2.0), revision `b47eee4e5b30c3d0c692553b99bc1b2b8417f3ed`. The rotation vector itself is ported in `@automovie/geometry` and cited there.

The derivatives of a distance, of an angle with and without an axis, and of the height of a surface over a plane are derived here, beside each function. A distance of solids is read by `AutoMoviePhysicsClearanceReading` with its nearest points and its normal. It changes by the normal times the difference of both points' velocities.

Constants: two origins closer than 10⁻⁹ m show no direction. An axis whose part square to the axis of a signed angle is shorter than 10⁻⁶ shows no angle about it. Points of a surface count as equally low within 10⁻¹² of its size. No constant is a size of a body.

Not done: a surface that rolls has no slip here, because its slip is a sum over time, so `x` and `z` of a round surface are refused unless they are open.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsStatementMeasuring.test.ts` reads contacts on three unlike rigs, and fourteen kinds of rows between a tree with a slide and a ball, a chain of hinges, a box and a sphere. Each column of these rows is compared with the difference over a small step of its own unknown, and the drift with the sum of the columns times the rates. Counted by hand are the height of a tilted box, a slip, a gap of two solids, the axes after a quarter turn and the values about half a turn. Values of 101 poses of a motion are compared with those of `AutoMovieKinematicsMotionMeasuring`. A scene that is moved as a whole, has other names or has 0.01 and 100 times its size keeps its values, exchanged sides are met at the same poses, and what is kept stays kept while both sides move.

Surfaces are not compared with `AutoMovieKinematicsMotionMeasuring`. The tests are written and have not been run.

- satisfied: true
