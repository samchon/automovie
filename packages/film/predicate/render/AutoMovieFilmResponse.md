# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.resolveAutoMovieFilmLens

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the camera intent (f-number, focus, focus pull), the camera position and forward axis and the shot second decide the lens.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Focus-pull cubic Bezier easing by monotonic bisection cites W3C CSS Easing Functions Level 1 at `src/internal/camera/prepareShotEasing.ts`, and the named quadratic easing curves cite Robert Penner (2002) at `packages/geometry/src/internal/keyframes/motion-sampling/prepareEase.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` varies shot seconds, easings, unrelated camera positions and forward axes (`(0, 0, -2)` and `(3, 4, 0)`), and asserts `null` for behind-camera targets, missing focus, missing `fNumber`, zero `cameraForward` and out-of-square cubic Bezier easing.

- satisfied: true

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.autoMovieFilmLensFromView

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the view's focus, aperture and pupil diameter decide the lens.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Field projection; `Number.MAX_VALUE` for a zero-width pupil is documented as the greatest stop.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` projects unrelated views including `pupilDiameter: 0` (asserting `fNumber: Number.MAX_VALUE`).

- satisfied: true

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

Sampling cites Hammersley, Shirley and Chiu (1997) and Cook et al. (1984); `planFilmSamples` (`src/internal/render/planFilmSamples.ts`, delegated by `src/render/AutoMovieFilmResponse.ts`) refuses missing `samples`, any `samples` outside `[2, 2^32 - 1]` (`MAX_SAMPLES`), `fps` outside `(0, Infinity)` and `fovY` outside `(0, 180)`, advances lens points by exact modular addition, and finds the strictly nearest coprime stride (breaking exact ties downward) in `coprimeNear`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` varies counts 2, 4 (asserting exact order `[2, 1, 0, 3]`), 7, 16 and 64 with a lens, a shutter and both, verifies subnormal positive `fps` and `fovY`, and asserts all thrown refusals for missing `samples`, invalid `samples` (`0`, `-1`, `NaN`, `1`, `1.5`, `4294967296`, `Infinity`), and out-of-range/non-finite `fps` and `fovY`.

It compares midpoint offsets in frames for a 180-degree shutter at 24 and 1e−308 fps, then checks the first disk corner and all finite offsets for an f/64 aperture at a field of view of 1e−310 degrees.

- satisfied: true

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.respondAutoMovieFilmColor

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the colour and the declared optics decide the response.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The three.js tone curves, ASC CDL v1.2, Rec.709 luma and the sRGB transfer function are named; the AgX floor follows the shader.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` compares four colours under three tone curves and two white balances, plus picture-indexed `look`, stops-indexed linear `look` and ASC CDL v1.2 `grade`.

- satisfied: true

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

`src/render/AutoMovieFilmResponse.test.ts` varies `cameraPosition` across unrelated positions `(0, 1.6, 4)` and `(-3, 2, 5)`.

- satisfied: true

# src/render/AutoMovieFilmResponse.ts#AutoMovieFilmResponse.IResolveFilmLensInput.cameraForward

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A declared input field: the camera's forward axis. It is read as data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A type field; no computation and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmResponse.test.ts` varies `cameraForward` across `(0, 0, -2)`, `(3, 4, 0)` and the zero vector `(0, 0, 0)` (returning `null`).

- satisfied: true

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

`src/render/AutoMovieFilmResponse.test.ts` feeds both `look` (picture-indexed and stops-indexed) and `grade` through `IRespondAutoMovieFilmColorProps.optics`.

- satisfied: true
