# Determinism

The same inputs must give the same bytes on every run, platform and request order.

## Draws

A counter stream returns the value at an index, so its result does not depend on how many values were read before. Derive each stream's seed from the film seed and ordered stable IDs, outermost owner first. Two quantities with different IDs then never share or shift each other's values.

## Order of operations

Floating-point addition is not associative. Keep the authored operand order in every sum, product chain and reduction, including weights that contribute zero. Changing that order to share or schedule work changes results.

Break ties by declaration order. Never let a hash map's iteration order, an object's key order from mutation history or a parallel completion order choose a result.
