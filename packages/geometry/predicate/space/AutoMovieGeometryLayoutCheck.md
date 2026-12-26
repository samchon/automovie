# src/space/AutoMovieGeometryLayoutCheck.ts#AutoMovieGeometryLayoutCheck.check

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`check`, `checkLayout`, `pairKey`, `uncovered`, `joinTimedOccupancy`, `intersects`, `readItems`, `compareCodeUnits`, `violation`, `appendNested`, `foldConstraintFindings`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `check` (src/space/AutoMovieGeometryLayoutCheck.ts:26) is decided solely by the supplied items, frozen flags and allowances.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`check`, `checkLayout`, `pairKey`, `uncovered`, `joinTimedOccupancy`, `intersects`, `readItems`, `compareCodeUnits`, `violation`, `appendNested`, `foldConstraintFindings`) was read in full. Method: Scalable-CCD temporal sort-and-sweep via `joinTimedOccupancy` followed by sorted closed interval set difference (`uncovered`) cited in src/internal/timed-occupancy/checkLayout.ts:13-29. Invalid items or allowances (unknown ids, self-allowances, inverted or non-finite intervals) are reported as findings and excluded while checking the rest.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryLayoutCheck.test.ts across disjoint/overlapping volumes, frozen pairs, split/merged allowances, input permutation invariance, and malformed item/allowance exclusions including non-finite intervals.

- satisfied: true
