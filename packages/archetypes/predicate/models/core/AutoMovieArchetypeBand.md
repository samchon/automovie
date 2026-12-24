# src/models/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.of

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This records a range with its unit and its source for a family's draw. Drawing from the range and reporting a value outside it happen in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Both ends are returned as given. The provisional mark is added only when it is passed, and nothing is converted, ordered or clamped.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

It declares no body, so it owes no mass or joint. `AutoMovieArchetypeBand.test.ts` checks that a reversed or provisional band is reported where a model draws from it, and that a unit other than the metre and its source survive in a drawn mass. The check of that unit has not run in CI.

- satisfied: false

# src/models/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.metres

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A length band is stated through this shorthand, which only writes the unit `m` into the same record the compiler reads.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The unit is the one thing it decides. A source in inches has to be converted by the caller, in sight.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

It yields a record and not a model. The core tests fix a length at half a metre with it and read back that length, the unit and the source. They see a reversed and a provisional range reported. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/models/core/AutoMovieArchetypeBand.ts#AutoMovieArchetypeBand.across

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The read rows are handed over whole with the figure to span, so that the compiler finds the least and the most among them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

It returns its arguments and the unit `m` in one object. An end that the source states itself is passed beside the rows and never compared with them here.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

It makes no shape of its own. The core tests span the observed lengths, skip a row without the figure and accept stated ends that enclose the rows. They see a stated end inside the rows and an empty set of rows reported. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false
