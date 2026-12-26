# src/geometry/loft/AutoMovieGeometryLoftSectionNative.ts#AutoMovieGeometryLoftSectionNative.chain

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`chain`, `declares`, `controls0`, `AutoMovieGeometryViewChain.of`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`chain`, `controls0`, `AutoMovieGeometryViewChain.of`) was read in full. Method: constructs the `4`-quarter conic chain (`AutoMovieGeometryViewChain.of`, Farin & Hansford ch. 13) when touch offsets or quarter splits are declared, refusing plain four-quarter sources or faulted chains via structured `refuseGeometry`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSectionNative.test.ts across scales `0.1`, `1`, `10` plus plain-source refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftSectionNative.ts#AutoMovieGeometryLoftSectionNative.curve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`curve`, `declares`, `valued`, `section`, `reader`, `chainPoint`, `chainPhase`, `prepare`, `pointFrom`, `phaseFrom`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`curve`, `chainPoint`, `chainPhase`, `pointFrom`, `phaseFrom`) was read in full. Method: prepares matched Cartesian point and phase-derivative readers (`4`-quarter `AutoMovieGeometryViewConic` or G1 `AutoMovieGeometryViewChain` when touch/splits are declared), returning structured refusals on invalid extents or shoulders.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSectionNative.test.ts across scales `0.1`, `1`, `10` plus negative-extent refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftSectionNative.ts#AutoMovieGeometryLoftSectionNative.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jet`, `declares`, `lists`, `controls`, `reader`, `met`, `towards`, `cartesianJet`, `AutoMovieGeometryViewSectionField.prepare`, `AutoMovieGeometryViewSectionReading.{validate,evaluate}`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jet`, `controls`, `cartesianJet`, `AutoMovieGeometryViewSectionField`, `AutoMovieGeometryViewSectionReading`) was read in full. Method: evaluates the second-order `(s, phi)` radial Hessian through either the split-quarter conic chain (`AutoMovieGeometryViewChain.jets`) or four-quarter physical source field and maps it to Cartesian `(point, t, tt, s, ss, st)` jets (`cartesianJet`), returning structured refusals on faulted inputs.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSectionNative.test.ts across scales `0.1`, `1`, `10` verifying primal position and station derivative.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftSectionNative.ts#AutoMovieGeometryLoftSectionNative.phase

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`phase`, `declares`, `valued`, `reader`, `chainPhase`, `prepare`, `phaseFrom`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`phase`, `chainPhase`, `phaseFrom`, `polarPhase`) was read in full. Method: evaluates polar `(r, r_phi, r_phiphi)` on the native four-quarter conic or chain and maps it to Cartesian point and first/second phase derivatives (`polarPhase`), returning structured refusals on invalid sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSectionNative.test.ts across scales `0.1`, `1`, `10` plus negative-extent refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftSectionNative.ts#AutoMovieGeometryLoftSectionNative.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `declares`, `controls0`, `AutoMovieGeometryViewChain.of`, `chainPoint`, `prepare`, `pointFrom`, `cartesian`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `chainPoint`, `pointFrom`, `cartesian`) was read in full. Method: prepares the finite Cartesian point evaluator over the native four-quarter conic (rotating out of each quarter exactly) or conic chain, returning structured refusals on faulted sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSectionNative.test.ts across scales `0.1`, `1`, `10` plus negative-extent refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftSectionNative.ts#AutoMovieGeometryLoftSectionNative.pointGrid

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`pointGrid`, `point`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`pointGrid`, `point`) was read in full. Method: pairs the native `point` reader with certified outward Cartesian axis bounds `(1 + 32 * eps) * maxExtent` only when `count` is a power of two in `[4, 0x40000000]` with no interior Hermite end inside `2*pi/count - 16*eps` and scales within `[eps, 1/eps]`; otherwise leaves `bounds: null`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSectionNative.test.ts across scales `0.1`, `1`, `10` plus non-power-of-two `bounds: null`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftSectionNative.ts#AutoMovieGeometryLoftSectionNative.radial

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`radial`, `declares`, `valued`, `reader`, `met`, `prepare`, `locate`, `AutoMovieGeometryViewConic.radius`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`radial`, `met`, `locate`) was read in full. Method: returns the polar radial phase jet `[r, r_phi, r_phiphi]` directly from the native conic quarter or chain jet `[0, 2, 5]`, returning structured refusals on faulted sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSectionNative.test.ts across scales `0.1`, `1`, `10` plus negative-extent refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftSectionNative.ts#AutoMovieGeometryLoftSectionNative.value

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`value`, `declares`, `controls0`, `AutoMovieGeometryViewChain.{of,read}`, `prepare`, `AutoMovieGeometryViewConic.radiusValue`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`value`, `AutoMovieGeometryViewConic.radiusValue`, `hypotBinary64`) was read in full. Method: returns the scalar polar radius `r(phi)` on the native four-quarter conic or conic chain (`hypotBinary64` of the ray intersection), returning structured refusals on faulted sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSectionNative.test.ts across scales `0.1`, `1`, `10` plus negative-extent refusal.

- satisfied: true
