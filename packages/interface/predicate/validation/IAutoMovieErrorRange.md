# src/validation/IAutoMovieErrorRange.ts#IAutoMovieErrorRange

## @evidence contracts/development/common.md#meaningful-documentation

A range records feasible bounds and their unit. Null marks an unbounded side, and open and whole preserve restrictions used by motion laws.

## @evidence contracts/development/design.md#principled-representation

The range tag selects inclusive numbers by default. Optional fields record excluded finite bounds and integer-only values at the producer.

## @evidence contracts/development/design.md#minimal-and-owned-surface

A single range carries the numeric requirements of archetype admission and motion refusal, including bounds that either domain can supply.
