# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.add

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`internal/motion-addition/addLaws.ts` adds up functions of time over numbered coordinates and reads no id except to name one in a finding. `drawManner.ts` hashes the ids of the wish, the body and the joint into the key of a draw, so an id chooses a number and never a way to calculate. Sizes, frequencies, delays, factors and seeds come from the statement. The constants are the error of a cubic with exact rates, the weights of the B-spline, the nanosecond within which two knots are one, the million pieces that a curve holds at most, the thousandth of its size to which an addition is written on a channel that tells no tolerance, and the two deviations at which a draw is cut.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A wave, a swing and a product of two curves become cubics with exact values and rates at their ends. `countPieces.ts` takes their number from the known error `h⁴/384 · max f''''`. The fourth derivative is bounded in `writeWave.ts` by the rule of Faà di Bruno, in `writeDecay.ts` by the energy of the swing, which never grows, and in `multiplyPieces.ts` by the rule of Leibniz. Noise is a uniform cubic B-spline over seeded numbers, whose weights are never negative and sum to 1. A draw is a normal number cut at two deviations, taken by rejection. The order of trailing coordinates is topological. `reachPieces.ts` takes a coarser tolerance by the same fourth power where the pieces do not fit a curve. The derivations stand at each function.

No open-source revision is cited, although `packages/kinematics/AGENTS.md` asks for one where an implementation exists. Repair: read one implementation of the rejection draw and one of the uniform B-spline with their tests, and cite both at `drawNumber.ts` and `writeNoise.ts`.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsMotionAddition.test.ts` compares every law with a formula or with the damped oscillator of `secondary-motion`, which shares no code with it: waves and swings over sizes from 0.01 to 100, frequencies from 0.1 to 20 Hz and dampings from 0.01 to 3. It lays ten additions in twenty orders, changes a period under a running phase, chains two trailing joints, scales one law by a size, a measure and a ramp at once, and reads the spread of a thousand seeds. It leaves out what cannot be laid and compares the rest with a movement that never had it, and it sums the part of each addition up to the whole. The rigs are a four-legged one with a shared turn, chains of hinges and a chain of slides, and one case only exchanges ids.

None of the cases added on 2026-12-24 has run. The case that reads a drawn manner through the reader also waits until `internal/staging-reading/checkStatement.ts` accepts `shift.free`. How a draw looks over a whole movement was never tried. Repair: run the file, then compare drawn repetitions with recorded ones.

- satisfied: false
