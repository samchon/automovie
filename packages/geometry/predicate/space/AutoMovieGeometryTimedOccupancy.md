# src/space/AutoMovieGeometryTimedOccupancy.ts#AutoMovieGeometryTimedOccupancy.join

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`join`, `joinTimedOccupancy`, `intersects`, `readItems`, `compareCodeUnits`, `violation`, `foldConstraintFindings`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `join` (src/space/AutoMovieGeometryTimedOccupancy.ts:26) is decided solely by the supplied item ids, time intervals and axis-aligned bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`join`, `joinTimedOccupancy`, `intersects`, `readItems`, `compareCodeUnits`, `violation`, `foldConstraintFindings`) was read in full. Method: single-list temporal sort-and-sweep with closed AABB intersection ported from Scalable-CCD (`sort_and_sweep`, `AABB::intersects`) cited in src/internal/timed-occupancy/joinTimedOccupancy.ts:13-33. Duplicate ids, non-finite or inverted intervals, and non-finite or inverted boxes are reported as findings and excluded while joining the valid items.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/space/AutoMovieGeometryTimedOccupancy.test.ts across disjoint/touching/overlapping intervals, permutation invariance, 20 seeded random configurations against brute force, empty input, and duplicate/inverted/non-finite item exclusions.

- satisfied: true
