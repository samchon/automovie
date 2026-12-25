# src/geometry/surface/AutoMovieGeometryViewSection.ts#AutoMovieGeometryViewSection.bare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bare`, `observations`, `prepare`, `engineViewConic/*`, `engineConicPreparation/*`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bare`, `observations`, `prepare`, `engineViewConic/*`) was read in full. Method: constructs the four-quarter rational quadratic conic source with G2 end-curvature correction (`AutoMovieGeometryViewConic`, `4` quarters, `16`/`17` quadrature/observation partition) while leaving girth and diagonal measurements at zero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewSection.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewSection.ts#AutoMovieGeometryViewSection.curvatures

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`curvatures`, `engineConicPreparation/curvatures`, `engineConicFieldJet/NUMBER`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`curvatures`, `engineConicPreparation/curvatures`, `engineConicPreparation/policy`) was read in full. Method: computes the `4` shared positive guide curvatures (smaller adjacent rational-quadratic endpoint curvature) over the numeric field `NUMBER`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewSection.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewSection.ts#AutoMovieGeometryViewSection.length

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`length`, `engineViewSectionConic/length`, `endLength`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`length`, `engineViewSectionConic/length`, `endLength`) was read in full. Method: adaptive rational-conic arclength quadrature (`1e-7` default target, `16`-panel base, `8192` visit cap, `MAX_DEPTH = 24` de Casteljau chord/control-polygon convex enclosure following Gravesen 1997); returns `null` for a faulted source, zero scale, or unclosed quadrature.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewSection.test.ts across scales `0.1`, `1`, `10`, diagonal axis scaling, zero-scale `null` and faulted-source `null`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewSection.ts#AutoMovieGeometryViewSection.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measure`, `engineViewSectionConic/length`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measure`, `engineViewSectionConic/length`) was read in full. Method: evaluates native-piece length at `1e-7` and `5e-8` target tolerances in the requested diagonal metric, returning `{ lengthMm, differenceMm }` or structured `refuseGeometry` when either admits no positive length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewSection.test.ts across scales `0.1`, `1`, `10` plus zero-scale refusal.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewSection.ts#AutoMovieGeometryViewSection.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`of`, `prepare`, `observations`, `diagonals`, `engineViewSectionConic/length`, `atan2Binary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`of`, `prepare`, `observations`, `diagonals`, `engineViewSectionConic/length`) was read in full. Method: prepares the four-quarter rational conic source (`4` quarters), evaluates box-corner diagonal radii via `atan2Binary64`, and measures native arclength girth (setting `Infinity` on unclosed quadrature).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewSection.test.ts across scales `0.1`, `1`, `10` plus negative-extent faulted section.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewSection.ts#AutoMovieGeometryViewSection.radius

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`radius`, `engineViewConic/radius`, `engineViewConic/read`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`radius`, `engineViewConic/radius`) was read in full. Method: evaluates the polar radius and first two angular derivatives (`r, dr, d2r`) on the `4`-quarter conic curve (`1e-150..1e150` binary64 scale guard); throws for a faulted source or unadmitted ray.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewSection.test.ts across scales `0.1`, `1`, `10` plus faulted-section throw.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewSection.ts#AutoMovieGeometryViewSection.range

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`range`, `engineViewSectionRange/create`, `engineViewSectionRange/measure`, `bracketedBisection`, `ceilLog2Binary64`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`range`, `engineViewSectionRange/create`, `bracketedBisection`, `TOLERANCE`) was read in full. Method: bisects downward from `ELLIPSE = sqrt(2) - 1` toward `0` and upward toward `1` (at most `64` steps scaled by perimeter over `TOLERANCE = 1e-6`), returning the admitted `[shoulder, girth]` interval or `null` when no monotone reach exists.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewSection.test.ts across scales `0.1`, `1`, `10` plus invalid-box `null`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewSection.ts#AutoMovieGeometryViewSection.solve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`solve`, `nearby`, `range`, `completed`, `searchIllinoisRoot`, `fault`, `TOLERANCE`, `ITERATIONS`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`solve`, `nearby`, `range`, `searchIllinoisRoot`, `TOLERANCE`, `ITERATIONS`) was read in full. Method: Illinois bracketed root search (`searchIllinoisRoot`, residual `TOLERANCE = 1e-6`, cap `ITERATIONS = 100`) over the admitted shoulder reach, retrying complete reach if a local bracket refuses; returns explicit reach/residual diagnostics alongside boundary or null section when unreachable.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewSection.test.ts across scales `0.1`, `1`, `10`, out-of-reach diagnostics, and invalid-box refusal.

- satisfied: true
