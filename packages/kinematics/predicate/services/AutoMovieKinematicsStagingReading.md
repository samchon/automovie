# src/services/AutoMovieKinematicsStagingReading.ts#AutoMovieKinematicsStagingReading.read

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`read` calls `readStaging` in `src/internal/staging-reading/`. Everything below it reads the declared staging, the lists of the admitted rigs and what was decided about earlier choices and cycles. One table, `STATEMENT_FIELDS`, says what each field of each statement is, and one walk reads them all. A name is compared with other names and has no other meaning. The test "no name has a meaning" replaces every id of three stagings by other text and gets the same numbers. A hold or a friction that nobody states comes from the site and its material.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

- Names: lookup through nested scopes, a map for each group and each pass (`findEntry.ts`).
- Rings of moments: depth first search with the moments that are open on a stack (`findMoment.ts`).
- Passes of a cycle until a moment: the greatest time that all bounds leave before it, by the shortest paths of a network of differences, over the least length of a pass (`leastDistances.ts`, `countPasses.ts`).
- Symmetry: conjugation of a rigid transform by the reflection or the turn of the rig (`mirrorBodyFrame.ts`).
- Step of a cycle: the power of a rigid transform by powers of its rotation vector and the sum of the turned steps (`powerTransform.ts`).
- Choice: the inverse of the cumulative weights at a uniform number of `AutoMovieGeometryRandom`, whose seed is derived from the seed, the ids and the passes (`drawGroup.ts`).
- Drawn number: the inverse of its law at such a number (`drawNumber.ts`). For the normal law Newton steps from the middle meet the share behind a place. That share is the series of Marsaglia, 2004, doi:10.18637/jss.v011.i04, and further out the continued fraction 26.2.14 of Abramowitz and Stegun (`normalQuantile.ts`).
- Place on a line: length along its segments (`placeOnLine.ts`). On a ball it is the length along great circles, and on the side of a cylinder the length on the unrolled side (`placeOnBall.ts`, `placeOnRound.ts`).

| Number | Origin | Unit | Holds for |
| --- | --- | --- | --- |
| 1e-6 | contract of a rigid transform | 1 | norms and sums of shares |
| 100, 300, 1000 | `AutoMovieStagingRank` | 1 | ranks that nobody states |
| 3 | from here on the continued fraction is used | deviations | the normal law |
| 64 | terms of that fraction | 1 | places from 3 deviations on |
| 2^-54 | half the step between two draws, so a draw of 0 has a finite place | 1 | draws of 53 bits |

A cycle whose passes nothing bounds is refused as `missing`. No other number ends the work.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieKinematicsStagingReading.test.ts` reads three stagings of unlike rigs and stagings of a machine with six equal legs. It compares every order of the statements, passes and phases, 500 steps along a screw with the closed formula, a mirror and a sixth of a turn with their own repetition, places on surfaces, numbers of a rig, the weights of a choice over 8,000 draws, rings, groups, own starts and ranks. These 28 tests passed in a plain Node process on 2026-12-24.

The rest was written afterwards and was not run. It covers cycles until a moment, statements that are called off, events, choices with conditions, the own moment of a choice that waits, the moments of a wish that follows a curve, the moments of drawn numbers and scattered places over 4,000 passes, a shift in time, places on round solids, names of an outer scope, a cord that is cut and formed, unlike approaches of equal wishes, and three warnings. Every expected value follows from the declaration, from the law or from geometry.

These refusals are of possible requests:

- A place on a ball or a round side beside a site whose normal leans against the surface. Declare the site along the normal.
- A shift in time of a moment that an event decides. Shift what follows it.
- A measure with more than two rates, or one with a rate in another unit than metres or degrees.
- The mirror of a site on a surface whose image has another normal.

Two choices at a later moment that hang on each other inside a group are found only when the outer one is decided. Repair: run the file, and correct what fails.

- satisfied: false
