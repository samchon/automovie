# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measure`, `measurePlanarArea`, `measureDoubledPlanarArea`, `sumDoubledArea`, `sumCrossProducts`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `measure` (src/geometry/primitive/AutoMovieGeometryPlanarArea.ts:23) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measure`, `measurePlanarArea`, `measureDoubledPlanarArea`, `sumDoubledArea`, `sumCrossProducts`, `overflowsBinary64`) was read in full. Method: shoelace formula (Green's theorem) translated to `points[0]` for cancellation reduction, falling back to unshifted coordinates if translation overflows (`sumDoubledArea.ts`, `sumCrossProducts.ts`). Fewer than 3 corners return `0`; binary64 overflow returns `Infinity`. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts, 'measures signed polygon area and doubled area across scales, windings, offsets and degenerate rings', calls `measure` through the public namespace across scales `1e-3`, `1`, `1e3`, CCW/CW windings, `< 3` corners (`0`), and overflow (`Infinity`).

- satisfied: true

# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measureDoubled

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measureDoubled`, `measureDoubledPlanarArea`, `sumDoubledArea`, `sumCrossProducts`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `measureDoubled` (src/geometry/primitive/AutoMovieGeometryPlanarArea.ts:34) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measureDoubled`, `measureDoubledPlanarArea`, `sumDoubledArea`, `sumCrossProducts`, `overflowsBinary64`) was read in full. Method: twice the signed shoelace area translated to `points[0]` with unshifted overflow fallback (`sumDoubledArea.ts`). Fewer than 3 corners return `0`; overflow returns `Infinity`. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts, 'measures signed polygon area and doubled area across scales, windings, offsets and degenerate rings', calls `measureDoubled` through the public namespace across scales `1e-3`, `1`, `1e3` and degenerate single-corner rings (`0`).

- satisfied: true

# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measureTuples

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measureTuples`, `measureTuplePlanarArea`, `sumDoubledArea`, `sumCrossProducts`, `overflowsBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `measureTuples` (src/geometry/primitive/AutoMovieGeometryPlanarArea.ts:47) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measureTuples`, `measureTuplePlanarArea`, `sumDoubledArea`, `sumCrossProducts`, `overflowsBinary64`) was read in full. Method: signed shoelace area over `[x, y]` tuples translated to `points[0]` with unshifted overflow fallback (`sumDoubledArea.ts`). Fewer than 3 corners return `0`; overflow returns `Infinity`. Holds no constant above 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts, 'measures signed polygon area and doubled area across scales, windings, offsets and degenerate rings', calls `measureTuples` through the public namespace across scales `1e-3`, `1`, `1e3`, CCW/CW windings, and `< 3` corners (`0`).

- satisfied: true
