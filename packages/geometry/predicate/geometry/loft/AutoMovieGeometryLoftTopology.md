# src/geometry/loft/AutoMovieGeometryLoftTopology.ts#AutoMovieGeometryLoftTopology.cap

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`cap`, `cap`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `cap` (src/geometry/loft/AutoMovieGeometryLoftTopology.ts:38) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`cap`, `cap`) was read in full. Method: a triangle fan with stated winding. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftTopology.test.ts across 3-vertex, 4-vertex and empty rings checking opposite top/bottom fan winding and zero output on an empty ring.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftTopology.ts#AutoMovieGeometryLoftTopology.zipper

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`zipper`, `ascending`, `positiveModulo`, `FULL_TURN`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `zipper` (src/geometry/loft/AutoMovieGeometryLoftTopology.ts:17) is decided solely by the two index rings and their phase arrays.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`zipper`, `ascending`, `positiveModulo`, `FULL_TURN`) was read in full. Method: two-pointer cyclic merge of two phase-ordered closed rings (`FULL_TURN = 2*pi` modulo reduction and sentinel closing vertex, advancing the lower ring on equal next phase). Holds no tolerance or constant beyond `2*pi`; loop executes exactly `lower.length + upper.length` steps.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftTopology.test.ts across unequal and equal ring counts (`3-2`, `3-7`, `5-5`, `8-3`), negative/multi-turn wrapped phases, tie-breaking, and exact `lower.length + upper.length` triangle count.

- satisfied: true
