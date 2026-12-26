# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.ISpectrum.density

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`density` (src/random/AutoMovieGeometrySpectralField.ts:61) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `density` (src/random/AutoMovieGeometrySpectralField.ts:61) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `density` (src/random/AutoMovieGeometrySpectralField.ts:61) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.ISpectrum.dispersion

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`dispersion` (src/random/AutoMovieGeometrySpectralField.ts:69) declares a signature only. Its name and parameters carry no action, body, body part or kind of object, and it has no constant or branch.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven at the declaration. `dispersion` (src/random/AutoMovieGeometrySpectralField.ts:69) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. Repair: cite the implementers' statements, or take type declarations out of the claim.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven at the declaration. `dispersion` (src/random/AutoMovieGeometrySpectralField.ts:69) is a type member that computes nothing; its implementers hold the method, constants and no-value results, and none is cited here. No test is attributed to the signature. Repair: cite the implementers' tests, or take type declarations out of the claim.

- satisfied: false

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.draw

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`draw`, `drawSpectralWaves`, `integrateSpectralVariance`, `GAUSS_LEGENDRE_8`, `spectralSpreadAxis`, `createRandom`, `deriveSeed`, `prepareAxisAngle`, `rotateVector`, `powBinary64`, `normalize`, `scale`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `draw` (src/random/AutoMovieGeometrySpectralField.ts:126) is decided solely by the spectrum callbacks, wavenumber band, count, direction, normal, spread, seed and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`draw`, `drawSpectralWaves`, `integrateSpectralVariance`, `GAUSS_LEGENDRE_8`, `spectralSpreadAxis`, `createRandom`, `deriveSeed`, `prepareAxisAngle`, `rotateVector`, `powBinary64`, `normalize`, `scale`) was read in full. Method: Tessendorf (2004, "Simulating Ocean Water", sections 3–4) sum-of-sinusoids spectral sampling over log-spaced wavenumber sub-bands integrated with 8-point Gauss-Legendre quadrature (`GAUSS_LEGENDRE_8`), Philox4x32-10 phases/angles (Salmon et al. SC11 2011), Gram-Schmidt spread axis with `4 * Number.EPSILON` collinearity fallback (`spectralSpreadAxis`), and Sun `fdlibm` `powBinary64`/`cosBinary64`/`sinBinary64`. No refusal or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometrySpectralField.test.ts across level, parallel-to-normal (`+Y`), tilted-normal and oblique directions, wide wavenumber ratios (`0.02..20`), zero and full `180°` spread, seed determinism/sensitivity, and exact `2 * variance` amplitude energy.

- satisfied: true

# src/random/AutoMovieGeometrySpectralField.ts#AutoMovieGeometrySpectralField.prepareSample

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSample`, `prepareSpectralFieldSample`, `cosBinary64`, `sinBinary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareSample` (src/random/AutoMovieGeometrySpectralField.ts:141) is decided solely by the supplied waves, world point, time and stated trigonometric constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSample`, `prepareSpectralFieldSample`, `cosBinary64`, `sinBinary64`, `hypotBinary64`) was read in full. Method: closed-form Tessendorf (2004, section 3) Gerstner wave sum computing value `sum(A cos theta)`, rate `sum(omega A sin theta)`, gradient `-sum(k A sin theta)` and horizontal shift `-sum((k / |k|) A sin theta)` (skipping `|k| === 0`) via Sun `fdlibm` `cosBinary64`/`sinBinary64` and scaled `hypotBinary64`. No tolerance, refusal or unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/random/AutoMovieGeometrySpectralField.test.ts across single-wave closed form, multi-wave spectra on arbitrary axes, zero-vector DC wave (`length === 0` leaving zero shift), and empty wave list returning the zero sample.

- satisfied: true
