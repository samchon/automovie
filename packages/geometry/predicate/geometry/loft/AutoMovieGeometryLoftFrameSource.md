# src/geometry/loft/AutoMovieGeometryLoftFrameSource.ts#AutoMovieGeometryLoftFrameSource.actual

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`actual`, `owner`, `validate`, `sameFrame`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`actual`, `owner`, `validate`, `refuseGeometry`) was read in full. Method: validates both bounding layers share one analytic `frameSource.axis`, returning `null` for layer-defined boundaries, the cached endpoint jet at `a.y`/`b.y`, or `axis.jet(station, parameter)` (refusing via `refuseGeometry` when the axis has no jet at `station`). Holds no constant above 3.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftFrameSource.test.ts across scales `1e-2`, `1`, `1e2`, returning `null` on layer-defined spans and refusing axes with no analytic jet.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftFrameSource.ts#AutoMovieGeometryLoftFrameSource.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`frame`, `readLoftChainFrame`, `admitLayerStation`, `locateLayerBracket`, `AutoMovieGeometryLoftCapSource.at`, `owner`, `AutoMovieGeometryStationHermite`, `engineLoftFrame/{horizontal,interpolate,rate}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`frame`, `readLoftChainFrame`, `admitLayerStation`, `AutoMovieGeometryStationHermite`, `engineLoftFrame/interpolate`) was read in full. Method: returns retained cap or common analytic axis frame directly when present, quintic/cubic `AutoMovieGeometryStationHermite` frame interpolation when framed derivatives are present, or Catmull-Rom origin + SO(3) rotation-rate Hermite (`1e-9` station domain tolerance in `admitLayerStation`, `1e-12` rotation-norm guard in `engineLoftFrame/interpolate`); refuses out-of-range stations via `refuseGeometry`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftFrameSource.test.ts across scales `1e-2`, `1`, `1e2` for retained analytic axes, layer-defined Hermite frames (bracketed and unbracketed), and out-of-range station refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftFrameSource.ts#AutoMovieGeometryLoftFrameSource.retain

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`retain`, `copyFrame`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`retain`, `copyFrame`) was read in full. Method: attaches copied `frameSource` and analytic first/second frame derivatives from `axis.jet(layer.y)` onto each layer, returning the chain unchanged when `axis.jet === undefined`. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftFrameSource.test.ts across scales `1e-2`, `1`, `1e2` for analytic-jet and null-jet axes.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftFrameSource.ts#AutoMovieGeometryLoftFrameSource.validate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`validate`, `sameFrame`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`validate`, `sameFrame`, `refuseGeometry`) was read in full. Method: checks `frameSource` presence (passing trivially when absent) and exact agreement of `station`, `frame`, `frameSlopes`, and `frameCurvatures` with the retained source, refusing mismatches via `refuseGeometry`. Holds no constant above 3.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftFrameSource.test.ts across scales `1e-2`, `1`, `1e2`, passing on retained layers and refusing tampered station metadata.

- satisfied: true
