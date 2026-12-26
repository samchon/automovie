# src/geometry/loft/AutoMovieGeometryLoftPhaseSource.ts#AutoMovieGeometryLoftPhaseSource.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jet`, `validate`, `conicRadius`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jet`, `validate`, `conicRadius`, `cosBinary64`, `sinBinary64`) was read in full. Method: linear cardinal combination of native four-quarter polar conic `(r, r_phi, r_phiphi)` jets (`1e-150..1e150` conic radius scale guard, `6`-component `[x, z, x_t, z_t, x_tt, z_tt]` planar rows across station orders `0, 1, 2`); throws on malformed station weights or curves (`validate`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftPhaseSource.test.ts across scales `1e-2`, `1`, `1e2` with reparameterization and malformed-station refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftPhaseSource.ts#AutoMovieGeometryLoftPhaseSource.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `validate`, `radiusValue`, `conicRadius`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `validate`, `radiusValue`, `conicRadius`, `cosBinary64`, `sinBinary64`) was read in full. Method: weighted polar radius combination `[r cos(phi), r sin(phi)]` over admitted four-quarter conic sections via deterministic `cosBinary64`/`sinBinary64`; throws on malformed station data (`validate`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftPhaseSource.test.ts across scales `1e-2`, `1`, `1e2` plus malformed-station refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftPhaseSource.ts#AutoMovieGeometryLoftPhaseSource.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `readLoftSeamCurvatures`, `readLoftSeamSlopes`, `finiteWeights`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `readLoftSeamCurvatures`, `readLoftSeamSlopes`, `finiteWeights`) was read in full. Method: natural cubic spline cardinal operator (`readLoftSeamCurvatures` tridiagonal system with `6` spline RHS factor, `readLoftSeamSlopes`) over `>= 2` strictly increasing coordinates and matching 4-quarter admitted conic curves; refuses invalid coordinates, mismatched counts, or malformed quarters via `refuseGeometry`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftPhaseSource.test.ts across scales `1e-2`, `1`, `1e2` plus `< 2`-knot and non-increasing coordinate refusals.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftPhaseSource.ts#AutoMovieGeometryLoftPhaseSource.station

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`station`, `locateSpan`, `AutoMovieGeometryStationHermite.{weights,combine}`, `finiteWeights`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`station`, `locateSpan`, `AutoMovieGeometryStationHermite.{weights,combine}`) was read in full. Method: quintic station Hermite basis evaluation (`4`, `5` degree powers in `prepareStationHermiteWeights`) on `[t_lo, t_hi]` with optional chain-rule `[dq/ds, d2q/ds2]` reparameterization; throws on out-of-domain/`NaN` `q`, malformed endpoint jets, or non-finite weights.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftPhaseSource.test.ts across scales `1e-2`, `1`, `1e2`, chain-rule reparameterization, and out-of-domain / `NaN` station refusals.

- satisfied: true
