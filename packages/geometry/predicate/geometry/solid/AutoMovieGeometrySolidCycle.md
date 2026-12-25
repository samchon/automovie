# src/geometry/solid/AutoMovieGeometrySolidCycle.ts#AutoMovieGeometrySolidCycle.centre

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`centre`, `solidCycleCentre`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `centre` (src/geometry/solid/AutoMovieGeometrySolidCycle.ts:205) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`centre`, `solidCycleCentre`) was read in full. Method: copy, arithmetic mean, nearest-period shift or linear interpolation on the cycle's chart, with the stated premises. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidCycle.ts#AutoMovieGeometrySolidCycle.copy

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`copy`, `solidCycleCopy`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `copy` (src/geometry/solid/AutoMovieGeometrySolidCycle.ts:115) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`copy`, `solidCycleCopy`) was read in full. Method: copy, arithmetic mean, nearest-period shift or linear interpolation on the cycle's chart, with the stated premises. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts confirming mutation isolation from `divide`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidCycle.ts#AutoMovieGeometrySolidCycle.divide

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`divide`, `solidCycleDivide`, `solidCyclePiece`, `solidCycleRemoved`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`divide`, `solidCycleDivide`, `solidCyclePiece`) was read in full. Method: lazily materializes per-segment exact ownership on `cycle.segments` and replaces `segment` with two `null` chord entries via `splice`. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidCycle.ts#AutoMovieGeometrySolidCycle.foot

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`foot`, `solidCycleFoot`, `segmentShare`, `solidCycleShift`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`foot`, `solidCycleFoot`, `segmentShare`, `hypotBinary64`) was read in full. Method: linear scan over cycle segments projecting `(u, shifted v)` onto each chord via clamped `segmentShare` and Euclidean chart distance (`hypotBinary64`); returns `{ segment: 0, share: 0, distance: Infinity }` for an empty chart.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts across scales `0.1`, `1`, `10` plus empty-chart `Infinity`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidCycle.ts#AutoMovieGeometrySolidCycle.held

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`held`, `solidCycleHeld`, `solidCycleRead`, `solidCycleFoot`, `solidCycleShift`, `solidCycleReadPolyline`, `solidCycleWindingCrossings`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`held`, `solidCycleHeld`, `solidCycleRead`, `solidCycleFoot`) was read in full. Method: delegates unedited exact cycles to `exact.kept(u, v)`, and on clip-edited cycles flips chord parity (`solidCycleRead`) when the nearest exact segment's chord orientation disagrees with its owner's exact curve (XOR crossing parity across chord-arc lenses).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts across unedited and divided cycles at scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidCycle.ts#AutoMovieGeometrySolidCycle.kept

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`kept`, `solidCycleRead`, `solidCycleReadPolyline`, `solidCycleWindingCrossings`, `solidCycleOn`, `solidCycleShift`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`kept`, `solidCycleRead`, `solidCycleReadPolyline`, `solidCycleWindingCrossings`) was read in full. Method: ray-crossing parity in chart coordinates (`6`-float packed winding segments, `1e-9` collinearity band for polyline tie checks, optional `along` curve evaluation on unedited winding segments), returning kept-side boolean or structured `along` refusal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidCycle.ts#AutoMovieGeometrySolidCycle.piece

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`piece`, `solidCyclePiece`, `solidCycleRemoved`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`piece`, `solidCyclePiece`, `solidCycleRemoved`) was read in full. Method: returns the exact boundary record and removed-side sign (`sense`, negated when `reversed`) from `cycle.segments[k]` if edited or `cycle.exact` if unedited, or `null` for chord segments. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts covering forward, reversed, divided and chord-only `null` cases.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidCycle.ts#AutoMovieGeometrySolidCycle.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `solidCyclePrepare`, `prepareSolidCycleChart`, `solidCyclePhaseIndex`, `solidCycleOn`, `solidCycleRead`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `solidCyclePrepare`, `prepareSolidCycleChart`, `solidCyclePhaseIndex`) was read in full. Method: prepacks `6`-float winding segment descriptors and phase-bucket CSR index (`0xffffffff` bucket sentinel) plus `along` segment membership flags once for repeated `kept` queries, returning structured `along` refusals if evaluation fails.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidCycle.ts#AutoMovieGeometrySolidCycle.shift

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`shift`, `solidCycleShift`, `nearestCycle`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `shift` (src/geometry/solid/AutoMovieGeometrySolidCycle.ts:221) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`shift`, `solidCycleShift`, `nearestCycle`) was read in full. Method: copy, arithmetic mean, nearest-period shift or linear interpolation on the cycle's chart, with the stated premises. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts covering periodic shift and undefined-period identity.

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidCycle.ts#AutoMovieGeometrySolidCycle.station

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`station`, `solidCycleStation`, `solidCycleReduce`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `station` (src/geometry/solid/AutoMovieGeometrySolidCycle.ts:171) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`station`, `solidCycleStation`, `solidCycleReduce`) was read in full. Method: copy, arithmetic mean, nearest-period shift or linear interpolation on the cycle's chart, with the stated premises. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/solid/AutoMovieGeometrySolidCycle.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true
