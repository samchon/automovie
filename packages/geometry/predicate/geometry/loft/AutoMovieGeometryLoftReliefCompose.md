# src/geometry/loft/AutoMovieGeometryLoftReliefCompose.ts#AutoMovieGeometryLoftReliefCompose.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jet`, `engineLoftRelief/jet`, `direction`, `bearing`, `periodicBSplineWeights`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `jet` (src/geometry/loft/AutoMovieGeometryLoftReliefCompose.ts:73) is decided solely by the target jet, relief control nets, station, phase and stated B-spline/trig constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jet`, `engineLoftRelief/jet`, `direction`, `bearing`, `periodicBSplineWeights`, `cosBinary64`, `sinBinary64`) was read in full. Method: exact second-order product rule over tensor-product uniform cubic B-spline height/bearing fields (`4x4` support, `1/6` cubic B-spline basis) and circular turning directions (`cosBinary64`/`sinBinary64`), mutating target only after all reliefs succeed and returning structured errors on malformed bearing nets. No unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftReliefCompose.test.ts across scales `0.1..10`, fixed and turning axes, agreement with `point`/`phase`, and malformed-bearing refusal leaving the target jet unchanged.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftReliefCompose.ts#AutoMovieGeometryLoftReliefCompose.phase

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`phase`, `height`, `admitPole`, `direction`, `bearing`, `periodicBSplineWeights`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `phase` (src/geometry/loft/AutoMovieGeometryLoftReliefCompose.ts:59) is decided solely by the phase value, relief control nets, station, phase, `collapsed` flag and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`phase`, `height`, `admitPole`, `direction`, `bearing`, `periodicBSplineWeights`, `cosBinary64`, `sinBinary64`) was read in full. Method: first-order product rule over tensor-product uniform cubic B-spline height/bearing fields (`4x4` support, `1/6` basis) and turning direction (`cosBinary64`/`sinBinary64`), refusing nonzero displacement at a collapsed pole (`admitPole`) or malformed bearing net without mutating caller inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftReliefCompose.test.ts across scales `0.1..10`, fixed and turning axes, parity with `point`/`jet`, and collapsed-pole refusal preserving caller vectors.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftReliefCompose.ts#AutoMovieGeometryLoftReliefCompose.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `height`, `admitPole`, `along`, `periodicBSplineWeights`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `point` (src/geometry/loft/AutoMovieGeometryLoftReliefCompose.ts:27) is decided solely by the point, reliefs, station, phase and `collapsed` flag.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `height`, `admitPole`, `along`, `periodicBSplineWeights`, `cosBinary64`, `sinBinary64`) was read in full. Method: tensor-product uniform cubic B-spline height accumulation (`4x4` support, `1/6` basis) along fixed, turning or bearing-field unit directions (`cosBinary64`/`sinBinary64`), refusing nonzero relief at a collapsed pole (`admitPole`) or malformed bearing without mutating caller inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftReliefCompose.test.ts across scales `0.1..10`, fixed and turning axes, inside/outside windows, and collapsed-pole refusal preserving the original point.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftReliefCompose.ts#AutoMovieGeometryLoftReliefCompose.preparePointStation

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareReliefPointStation`, `basis`, `width`, `jet`, `along`, `admitPole`, `positiveModulo`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `preparePointStation` (src/geometry/loft/AutoMovieGeometryLoftReliefCompose.ts:43) is decided solely by the reliefs, station, `collapsed` flag and phase.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareReliefPointStation`, `basis`, `width`, `jet`, `along`, `admitPole`, `positiveModulo`, `cosBinary64`, `sinBinary64`) was read in full. Method: station-window prefilter returning `null` when no relief covers `s`, precomputing uniform cubic B-spline station weights (`4`-tap support) and bearing cross products to produce bit-identical results to `point`. No unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftReliefCompose.test.ts across empty/outside stations (`null` reader), multiple scales `0.1..10`, and bit-identical (`Object.is`) parity with `point`.

- satisfied: true
