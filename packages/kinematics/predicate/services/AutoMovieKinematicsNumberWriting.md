# src/services/AutoMovieKinematicsNumberWriting.ts#AutoMovieKinematicsNumberWriting.write

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`write` calls `writeKeys` in `src/internal/motion-addition/`. It gets values, rates and seconds and knows neither what the number means nor whose it is.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

A cubic Hermite piece joins two keys. A key without a rate takes the mean of the slopes beside it, limited after Fritsch and Carlson, 1980, doi:10.1137/0717021, so that no piece leaves the values at its ends (`limitMonotoneTangents.ts`). Such a first or last key has the rate 0. The pieces are exact, so the function has no tolerance. No number of its own decides anything.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

The function reads no rig. `AutoMovieKinematicsNumberWriting.test.ts` checks a fixed number, keys that fall over time, the cube of the time as the exact cubic of two keys with rates, and keys that never come. The expected values follow from the declaration.

The file was never run. Repair: run it, and correct what fails.

- satisfied: false
