# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.resolveAutoMovieFilmLens

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the camera intent (f-number, focus, focus pull), the camera position and forward axis and the shot second decide the lens.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`src/internal/camera/prepareShotEasing.ts` now cites W3C CSS Easing Functions Level 1 for cubic Bezier easing by monotonic bisection, but the named curves in `packages/geometry/src/internal/keyframes/motion-sampling/prepareEase.ts:15` (owned by `@automovie/geometry`) still name no work. Repair: add `@reference` for the named curves at the geometry owner.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` varies the shot second and easing with one camera axis and one f-number; the nulls for an invalid easing, a zero forward axis and a missing f-number are not asserted. Repair: add unrelated camera axes and those null cases.

- satisfied: false

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.autoMovieFilmLensFromView

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the view's focus, aperture and pupil diameter decide the lens.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Field projection; `Number.MAX_VALUE` for a zero-width pupil is documented as the greatest stop.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` projects one view only, and never the zero pupil. Repair: assert unrelated views including `pupilDiameter: 0`.

- satisfied: false

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.autoMovieFilmResponseMatrix

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only EV100 and the white-balance temperature decide the matrix.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Exposure after ISO 12232, adaptation with CAT02 (CIE 159) toward the IEC 61966-2-1 D65 white; the factor 1.2 is explained.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`packages/render/src/internal/film-compositing/readRendererOptics.test.ts` varies exposure through the public name, and `src/render/AutoMovieFilmResponse.test.ts` exercises the white-balanced path through `respondAutoMovieFilmColor`.

- satisfied: true

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.autoMoviePlanckianWhite

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the temperature decides the white.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The Kim et al. (2002) cubic spline of the Planckian locus over 1667-25000 K, cited; temperatures outside are clamped to the range, as stated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` asserts 3200 K, 12000 K and the clamping below and above the range.

- satisfied: true

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.planAutoMovieFilmSamples

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the optics, the frame rate, the vertical field of view and the frame second decide the samples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Sampling cites Hammersley, Shirley and Chiu (1997) and Cook et al. (1984); `planAutoMovieFilmSamples` (`src/render/AutoMovieFilmResponse.ts`) refuses missing `samples`, any `samples` that is not a safe integer `>= 2` (matching `IAutoMovieFilmOptics.samples`), and non-finite or out-of-range `fps`/`fovY`, while `coprimeNear` bounds its search to `offset < count`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` varies counts 2, 7, 16 and 64 with a lens, a shutter and both, and asserts all thrown refusals for missing `samples`, invalid `samples` (`0`, `-1`, `NaN`, `1`, `1.5`, `Infinity`), and out-of-range/non-finite `fps` and `fovY`.

- satisfied: true

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.respondAutoMovieFilmColor

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the colour and the declared optics decide the response.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The three.js tone curves, ASC CDL v1.2, Rec.709 luma and the sRGB transfer function are named; the AgX floor follows the shader.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` compares four colours under three tone curves and two white balances, but never passes a `look` or a `grade`. Repair: assert both, including a look whose input is the linear picture.

- satisfied: false

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.PLANCKIAN_RANGE

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A temperature range in kelvin; no subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The validity range of the Kim et al. (2002) spline, stated with it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` reads it and asserts the clamping at both ends.

- satisfied: true

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.IResolveFilmLensInput.intent

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A declared input field: the camera's focus intent. It is read as data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A type field; no computation and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` feeds it with and without a focus, a focus pull and an easing.

- satisfied: true

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.IResolveFilmLensInput.cameraPosition

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A declared input field: the camera position. It is read as data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A type field; no computation and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Every public test passes the same camera position. Repair: vary it on unrelated axes.

- satisfied: false

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.IResolveFilmLensInput.cameraForward

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A declared input field: the camera's forward axis. It is read as data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A type field; no computation and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Every public test passes the same forward axis `(0, 0, -2)`. Repair: vary it, including a zero vector.

- satisfied: false

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.IResolveFilmLensInput.shotSecond

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A declared input field: the shot second. It is read as data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A type field; no computation and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` feeds seconds before, inside and after a focus pull.

- satisfied: true

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.IRespondAutoMovieFilmColorProps.color

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A declared input field: the linear colour. It is read as data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A type field; no computation and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` feeds neutral, shadow and saturated colours.

- satisfied: true

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.IRespondAutoMovieFilmColorProps.optics

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A declared input field: the film optics. It is read as data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A type field; no computation and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No public test feeds `look` or `grade` through it. Repair: assert both.

- satisfied: false
