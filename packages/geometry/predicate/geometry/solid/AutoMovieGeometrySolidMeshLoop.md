# src/geometry/solid/AutoMovieGeometrySolidMeshLoop.ts#AutoMovieGeometrySolidMeshLoop.aligned

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`aligned`, `solidMeshLoopAligned`, `solidMeshLoopArc`, `AutoMovieGeometrySolidVector.{sub,norm}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`aligned`, `solidMeshLoopAligned`, `solidMeshLoopArc`) was read in full. Method: rotates `cycle` to start at its vertex nearest `loop[0]` in Euclidean 3D distance and picks forward vs reversed orientation by comparing chord-arclength quarter-turn (`>= pi/2`) proximity to `loop`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshLoop.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshLoop.ts#AutoMovieGeometrySolidMeshLoop.arc

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`arc`, `solidMeshLoopArc`, `AutoMovieGeometrySolidVector.{sub,norm}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`arc`, `solidMeshLoopArc`) was read in full. Method: closed polyline cumulative Euclidean chord-length parameterization scaled to `[0, 2*pi)`, returning all zeros when total chord length is not positive. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshLoop.test.ts across scales `0.1`, `1`, `10` plus collapsed-loop zero return.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshLoop.ts#AutoMovieGeometrySolidMeshLoop.keeps

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`keeps`, `solidMeshLoopKeeps`, `solidCycleReadPolyline`, `solidMeshLoopMinimum`, `solidMeshLoopDistance`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`keeps`, `solidMeshLoopKeeps`, `solidCycleReadPolyline`, `solidMeshLoopMinimum`) was read in full. Method: evaluates kept-side polyline parity (`solidCycleReadPolyline`) and verifies that first-fundamental-form (`E, F, G`) segment distance is at least `margin`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshLoop.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshLoop.ts#AutoMovieGeometrySolidMeshLoop.nearest

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`nearest`, `solidMeshLoopNearest`, `solidCycleFoot`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`nearest`, `solidMeshLoopNearest`, `solidCycleFoot`) was read in full. Method: arithmetic mean of `solidCycleFoot` Euclidean chart distances across the query points, returning `Infinity` for an empty loop. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshLoop.test.ts across scales `0.1`, `1`, `10` plus empty-loop `Infinity`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidMeshLoop.ts#AutoMovieGeometrySolidMeshLoop.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `solidMeshLoopPrepare`, `solidMeshLoopState`, `solidMeshLoopKeeps`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `solidMeshLoopPrepare`, `solidMeshLoopState`) was read in full. Method: precomputes per-loop packed charts, segment deltas and chart bounding boxes for first-fundamental-form Cauchy-Schwarz lower-bound pruning (`margin^2 * (1 + 1e-9)` strict excess), falling back to live `solidMeshLoopKeeps` for nonpositive or non-finite periods.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidMeshLoop.test.ts across scales `0.1`, `1`, `10` plus non-finite period fallback.

- satisfied: true
