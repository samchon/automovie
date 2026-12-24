# src/services/AutoMovieKinematicsPoseSolve.ts#AutoMovieKinematicsPoseSolve.solve

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The statements, the rigs, the pose to stay near, the costs and the listed freedoms decide the result. Bodies, links, coordinates and chains are read by number. Ids are read for the text of a finding and for the names in the report alone. The side to which a chain bends, its comfort and all ranges come from its rig. One call serves any number of bodies and chains, and no branch asks what a body is.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

All wishes are first asked as equations of one small matrix with the least departure, for at most 12 rounds. Where that finds nothing, Gauss-Newton steps are taken in a bounded box by the ranked program of `AutoMovieKinematicsRankedProgram`. The box grows and shrinks by the result as in `least_squares` of MuJoCo (Apache-2.0), revision `da8449a12f4ced1b41fbb8418b863ef437037957`, and in the trust region of Momentum (MIT), revision `fbe46119a0150c419b0bc2ec9f1769049b00a0a5`. Both gave the method and no code. The step that restores a stronger wish is the correction of second order of R. Fletcher, known by its rule. The border of a ball is asked by flat lines around it, the method of placo (MIT), revision `c805092d1f715339e953efb55ced86ce5bb0966e`. `firm` is the least value of a projected second derivative by the method of C. Lanczos.

A miss is called impossible only by the lengths of `AutoMovieKinematicsReach` or by the range of the asked coordinate. A miss of a turn is never proven.

Constants, all of them tests of when to stop or how far one step is trusted: a rank counts as met at 0.1 of its tolerance, and a step below 0.001 of the width of an unknown is small. One step turns by 0.5 radians and shifts by half of the reach at most. A far target is followed in parts of 0.04 radians and 0.04 of the reach, with half of the rounds. Rates are read 0.1 ms before and after the moment. No constant is a size of a body.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsPoseSolve.test.ts` and `internal/pose-solve/solvePose.test.ts` ask it of chains of hinges, a body on two feet, a body on four, a machine on tracks, and rigs with a table, a sum, a latch, a closed loop and dependent ranges. Least departure, `firm` and the rates are compared with a scan of a plane chain, misses with sums of lengths, and each derivative with the difference over a small step. A wheel turns where its axle is led and leads it where it is turned, and a wish that cannot be read takes nothing from the others.

Every one of these tests that was written with the body is unrun, and so is the body itself. That one joined solve holds for a full body with all its contacts, that following passes a solid or a turning target, that costs of a divided turn give equal answers, and that an addition on a frame has the right rank stay untried until the tests run. Known from the experiment before it: a contact with several separate valleys was met from 6 of 20 starts, and no test asks for more.

- satisfied: false
