# src/services/AutoMovieFilmCamera.ts#AutoMovieFilmCamera.projection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/camera/projection.ts` takes the near and far distances from the lens. The two sensor extents, their shifts and the focal length determine the four edges. Projecting a gate needs no scene lookup.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The OpenUSD film window scales a shifted sensor edge by near distance over focal length. `productRatio` preserves the binary inputs when the intermediate slope overflows or vanishes. A nonpositive size or distance, a collapsed gate or an unrepresentable bound leaves no projection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/services/AutoMovieFilmCamera.test.ts` checks every edge of a landscape gate and a shifted portrait gate, cancels near distance against focal length down to a subnormal input, and checks zero, reversed and negative dimensions. `src/operations/AutoMovieFilmOperations.test.ts` checks that the installed projection service is this same function.

- satisfied: true

# src/services/AutoMovieFilmCamera.ts#AutoMovieFilmCamera.exposure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/camera/exposure.ts` reads the lens's focal length and settings. The aperture divides the focal length to give the pupil diameter. The shutter, ISO and aperture control the gain independently of the scene.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Filament's photographic exposure uses ISO 100 as the sensitivity reference, shutter duration in seconds and the factor 1.2 for saturation exposure. The exceptional quotient keeps the two factors of the f-number separate. Invalid settings or a pupil or gain outside the positive representable range yield no exposure.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/services/AutoMovieFilmCamera.test.ts` checks pupil diameters of 25 and 6 with gains of 1/240 and 1/480. Scaling shutter, aperture, focal length and ISO together preserves a unit pupil and gain of 1/120 even when the square cannot be represented. Each nonpositive setting is checked separately.

- satisfied: true

# src/services/AutoMovieFilmCamera.ts#AutoMovieFilmCamera.frame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`src/internal/camera/placeCamera.ts` receives a prepared gate with world points, or a transform with an optional parent, aim and group. The caller resolves the points. Their names and the shapes that supplied them play no role in placement.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`fitSingle` and `fitGroup` use Gaffer's limiting planes and the lens's clipping distances in metres. `fitPair` uses Lino and Christie's toric construction. A direction of zero length, missing extent, coincident targets or a fit outside the clipping planes leaves no camera for the requested constraints.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/services/AutoMovieFilmCamera.test.ts` checks translated and rotated parents, aim, reversed points, different scales, a right-triangle pair and groups on and beyond both clipping planes. `src/operations/AutoMovieFilmOperations.test.ts` exercises the registered function on a two-link post and a five-link quadruped. Single and keyed shots preserve the original service findings while retaining every available frame.

The public group tests use vertical and horizontal extents at both exact clipping boundaries. Beyond either plane, a held shot has no reader. A tracking shot retains its reader with the original framing finding, and each unavailable frame identifies the clipping constraint at the placement field.

- satisfied: true
