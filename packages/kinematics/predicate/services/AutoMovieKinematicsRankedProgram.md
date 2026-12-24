# src/services/AutoMovieKinematicsRankedProgram.ts#AutoMovieKinematicsRankedProgram.solve

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

The function gets numbers: rows, bounds, weights and a number of rounds. `checkRanks` compares lengths and bounds, and `solveRanks` with `loadRanks`, `serveRank`, `leastDistance`, `settleRows` and `measurePressures` reads the same arrays. No rig, joint, unit or name reaches any of them.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

The method is the ranked program of DAQP 23adf78c95d9 (MIT), which was read: `hierarchical.c` for the ranks, `daqp.c` and `auxiliary.c` for the shortest vector in one rank. Its factors with one row more or less are those of `prepareIncrementalLdl` in geometry, ported from the same source. The pressures follow the sensitivities of LexLS, `lexlse.h` (BSD-3-Clause), as a method.

Four things differ. One factor scales a whole rank, because a factor for each row changes what least squares mean. All equations of a rank enter at once. The softness is always taken out. A row counts as implied against the length with which it came: against its own rest, as in the source, a repeated row is rounding that passes for a direction.

The thresholds of `RANKED_LIMITS` compare scaled rows and hold no length and no angle. A bound that does not enter may be passed by a millionth of its row. The caller limits the rounds, and an answer that used them up says so.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

It has no rig, so the promise is held on programs. `AutoMovieKinematicsRankedProgram.test.ts` compares with answers by hand. `solveRanks.test.ts` compares 200 cascades of equations with 3 to 14 unknowns with their null spaces, every third with a row that repeats a stronger one, and 60 programs with ranges with a trial of every set of rows at a bound. It probes 100 larger ones for a better point nearby, compares pressures with differences of the miss, and shows that a weaker rank changes no stronger miss, that equal programs give equal bits, and that used-up rounds are told.

Programs without sense are refused with the rank and the row: a least value above the greatest, arrays of another length, an unknown without weight.

- satisfied: true
