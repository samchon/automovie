# src/geometry/curve/AutoMovieGeometryStationHermite.ts#AutoMovieGeometryStationHermite.combine

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`combine`, `interpolateStationHermite`, `interpolateStationHermiteComponent`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `combine` (src/geometry/curve/AutoMovieGeometryStationHermite.ts:79) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`combine`, `interpolateStationHermite`, `interpolateStationHermiteComponent`) was read in full. Method: a weighted sum of end values, slopes and curvatures, or a layout of nine plane numbers. Its numerals above 3 are those of that definition: `4` (src/internal/station-hermite/interpolateStationHermiteComponent.ts:15), `5` (src/internal/station-hermite/interpolateStationHermiteComponent.ts:16).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryStationHermite.test.ts, 'reproduces independent cubic and quintic values, slopes and curvatures' and 'prepares reusable weights across widths and extracts framed loft layer ends', call `combine` through the public namespace across widths `0.25`, `2`, `10`, orders `0`, `1`, `2`, and cubic/quintic modes; `combine` always returns the weighted tuple.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryStationHermite.ts#AutoMovieGeometryStationHermite.component

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`component`, `interpolateStationHermiteComponent`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `component` (src/geometry/curve/AutoMovieGeometryStationHermite.ts:96) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`component`, `interpolateStationHermiteComponent`) was read in full. Method: a weighted sum of end values, slopes and curvatures, or a layout of nine plane numbers. Its numerals above 3 are those of that definition: `4` (src/internal/station-hermite/interpolateStationHermiteComponent.ts:15), `5` (src/internal/station-hermite/interpolateStationHermiteComponent.ts:16).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryStationHermite.test.ts, 'preserves frame numbers and evaluates a single component without cross-talk' and 'prepares reusable weights across widths and extracts framed loft layer ends', call `component` through the public namespace across widths `0.25`, `2`, `10`, orders `0`, `1`, `2`, and cubic/quintic modes, verifying exact agreement with `combine` without channel cross-talk.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryStationHermite.ts#AutoMovieGeometryStationHermite.flat

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`flat`, `flattenSectionFrame`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `flat` (src/geometry/curve/AutoMovieGeometryStationHermite.ts:129) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`flat`, `flattenSectionFrame`) was read in full. Method: a weighted sum of end values, slopes and curvatures, or a layout of nine plane numbers. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryStationHermite.test.ts, 'preserves frame numbers and evaluates a single component without cross-talk' and 'prepares reusable weights across widths and extracts framed loft layer ends', call `flat` through the public namespace across scales `1e-2`, `1`, `1e2` and rotated frame axes and verify exact round-trip with `unflat`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryStationHermite.ts#AutoMovieGeometryStationHermite.frameEnd

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`frameEnd`, `prepareLoftFrameEnd`, `flattenSectionFrame`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `frameEnd` (src/geometry/curve/AutoMovieGeometryStationHermite.ts:117) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`frameEnd`, `prepareLoftFrameEnd`, `flattenSectionFrame`) was read in full. Method: a weighted sum of end values, slopes and curvatures, or a layout of nine plane numbers. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryStationHermite.test.ts, 'prepares reusable weights across widths and extracts framed loft layer ends', calls `frameEnd` through the public namespace across scales `1e-2`, `1`, `1e2` and rotated axes, verifying flattened `value`, `slope`, and `curvature`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryStationHermite.ts#AutoMovieGeometryStationHermite.framed

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`framed`, `isFramedLoftLayer`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `framed` (src/geometry/curve/AutoMovieGeometryStationHermite.ts:109) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`framed`, `isFramedLoftLayer`) was read in full. Method: a weighted sum of end values, slopes and curvatures, or a layout of nine plane numbers. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryStationHermite.test.ts, 'prepares reusable weights across widths and extracts framed loft layer ends', calls `framed` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying both `false` (no `dFrame`) and `true` (with `dFrame`) results.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryStationHermite.ts#AutoMovieGeometryStationHermite.prepareWeights

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareWeights`, `prepareStationHermiteWeights`, `cubicHermiteBasis`, `quinticHermiteBasis`, `powBinary64` and its bit-exact `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareWeights` (src/geometry/curve/AutoMovieGeometryStationHermite.ts:64) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareWeights`, `prepareStationHermiteWeights`, `cubicHermiteBasis`, `quinticHermiteBasis`, `powBinary64` and its `binary64Operations` helpers) was read in full. Method: cubic (C1) and quintic (C2) Hermite polynomial basis functions and their 1st/2nd derivatives (Burden & Faires *Numerical Analysis*; Farin *Curves and Surfaces for CAGD*) scaled by `width^k` via V8/fdlibm `powBinary64` (`src/internal/binary64/binary64Operations/powBinary64.ts`). Numerals `4`, `5`, `6`, `10`, `12`, `15`, `20`, `30`, `60`, `120` in `cubicHermiteBasis`/`quinticHermiteBasis`/`prepareStationHermiteWeights` are exact integer polynomial coefficients and tuple indices; IEEE-754 hex masks/polynomial constants in `powBinary64` come verbatim from fdlibm/V8 `e_pow.c`. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryStationHermite.test.ts, 'prepares reusable weights across widths and extracts framed loft layer ends', calls `prepareWeights` through the public namespace across widths `0.25`, `2`, `10`, orders `0`, `1`, `2`, and cubic/quintic modes, verifying exact parity with `weights`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryStationHermite.ts#AutoMovieGeometryStationHermite.unflat

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`unflat`, `unflattenSectionFrame`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `unflat` (src/geometry/curve/AutoMovieGeometryStationHermite.ts:137) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`unflat`, `unflattenSectionFrame`) was read in full. Method: a weighted sum of end values, slopes and curvatures, or a layout of nine plane numbers. Its numerals above 3 are those of that definition: `4` (src/internal/station-hermite/unflattenSectionFrame.ts:9), `5` (src/internal/station-hermite/unflattenSectionFrame.ts:9), `6` (src/internal/station-hermite/unflattenSectionFrame.ts:10), `7` (src/internal/station-hermite/unflattenSectionFrame.ts:10), `8` (src/internal/station-hermite/unflattenSectionFrame.ts:10).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryStationHermite.test.ts, 'preserves frame numbers and evaluates a single component without cross-talk' and 'prepares reusable weights across widths and extracts framed loft layer ends', call `unflat` through the public namespace across scales `1e-2`, `1`, `1e2` and rotated frame axes.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryStationHermite.ts#AutoMovieGeometryStationHermite.weights

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`weights`, `stationHermiteWeights`, `prepareStationHermiteWeights`, `cubicHermiteBasis`, `quinticHermiteBasis`, `powBinary64` and its `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `weights` (src/geometry/curve/AutoMovieGeometryStationHermite.ts:47) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`weights`, `stationHermiteWeights`, `prepareStationHermiteWeights`, `cubicHermiteBasis`, `quinticHermiteBasis`, `powBinary64` and its `binary64Operations` helpers) was read in full. Method: cubic (C1) and quintic (C2) Hermite polynomial basis functions and their 1st/2nd derivatives (Burden & Faires *Numerical Analysis*; Farin *Curves and Surfaces for CAGD*) scaled by `width^k` via V8/fdlibm `powBinary64`. All polynomial coefficients are exact integers of the Hermite basis; all binary64 masks/coefficients in `powBinary64` are verbatim fdlibm/V8 constants. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryStationHermite.test.ts, 'selects exact endpoint values or slope and omits curvature in cubic mode', 'reproduces independent cubic and quintic values, slopes and curvatures', and 'prepares reusable weights across widths and extracts framed loft layer ends', call `weights` through the public namespace across widths `0.25`, `2`, `10`, orders `0`, `1`, `2`, and cubic/quintic modes.

- satisfied: true
