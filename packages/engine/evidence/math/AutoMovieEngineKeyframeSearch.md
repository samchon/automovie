# src/math/AutoMovieEngineKeyframeSearch.ts#AutoMovieEngineKeyframeSearch.firstAtOrAfter

## @evidence contracts/development/common.md#meaningful-documentation

Finds the first key at or after a sample in seconds. Callers provide the count and a reader for nondecreasing keys. An exact repeated key belongs to its first occurrence. An empty or exhausted clock returns the count.

## @evidence contracts/development/implementation.md#principled-implementation

Godot's lower-bound `Span::bisect` in `core/templates/span.h` discards the midpoint and all earlier keys when its value precedes the sample. Otherwise it keeps the midpoint as a candidate and searches the earlier keys. The half-open search includes the count as the insertion index after the last key.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each probe halves the remaining range. The search borrows the caller's key reader, uses constant storage and never walks the untouched keys.
