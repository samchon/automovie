# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieIrradianceGrid

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`autoMovieIrradianceGrid`, `irradianceGrid`, `weldDistance`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `autoMovieIrradianceGrid` (src/render/AutoMovieGeometryFilmShading.ts:29) is decided solely by the supplied bounding box and spacing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`autoMovieIrradianceGrid`, `irradianceGrid`, `weldDistance`) was read in full. Method: regular 3D Cartesian probe lattice for band-2 spherical harmonic irradiance volumes cited to Ramamoorthi & Hanrahan (2001) in src/internal/film-shading/irradianceGrid.ts:9-16, with binary64 relative step-rounding tolerance `weldDistance` (`1e-12`). Non-finite or inverted bounds, non-positive spacing, or non-safe-integer probe counts throw `RangeError`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts on an asymmetric bounding box and spacing, verifying exact axis counts and probe count.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieIrradianceOf

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`autoMovieIrradianceOf`, `irradianceOf`, `sphericalBasis`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `autoMovieIrradianceOf` (src/render/AutoMovieGeometryFilmShading.ts:57) is decided solely by the probe coefficients and receiver normal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`autoMovieIrradianceOf`, `irradianceOf`, `sphericalBasis`, `hypotBinary64`) was read in full. Method: 9-coefficient band-2 real spherical harmonic irradiance evaluation cited to Ramamoorthi & Hanrahan (2001) §3 in src/internal/film-shading/irradianceOf.ts:9-15, using normalized `hypotBinary64` direction and standard SH normalization factors (`0.282095`, `0.488603`, `1.092548`, `0.315392`, `0.546274`). Zero or non-finite normals return `[0, 0, 0]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across orthogonal, non-unit, and oblique receiver directions on a uniform-radiance probe.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieSliceVisibility

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`autoMovieSliceVisibility`, `sliceVisibility`, `cosBinary64`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `autoMovieSliceVisibility` (src/render/AutoMovieGeometryFilmShading.ts:89) is decided solely by the projected normal, slice length and horizon angles.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`autoMovieSliceVisibility`, `sliceVisibility`, `cosBinary64`, `sinBinary64`) was read in full. Method: closed-form cosine-weighted hemisphere slice visibility integral cited to Jiménez, Wu, Pesce & Jarabo (2016) GTAO eq. (7) in src/internal/film-shading/sliceVisibility.ts:4-11, clamping horizon angles to `[-pi/2, pi/2]` around `normal` and evaluating via deterministic binary64 `cosBinary64`/`sinBinary64`. No iteration limit applies.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts on open hemisphere (`1`) and fully occluded (`0`) slices.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieSphericalBasis

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`autoMovieSphericalBasis`, `sphericalBasis`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `autoMovieSphericalBasis` (src/render/AutoMovieGeometryFilmShading.ts:108) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`autoMovieSphericalBasis`, `sphericalBasis`) was read in full. Method: the real spherical harmonics of bands 0 to 2, cited to Ramamoorthi and Hanrahan 2001, with the normalization formula stated. Its numerals above 3 are those of that definition: `0.282095` (src/internal/film-shading/sphericalBasis.ts:7), `0.488603` (src/internal/film-shading/sphericalBasis.ts:8), `1.092548` (src/internal/film-shading/sphericalBasis.ts:11), `0.315392` (src/internal/film-shading/sphericalBasis.ts:13), `0.546274` (src/internal/film-shading/sphericalBasis.ts:15).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across orthogonal unit directions (`+Z`, `+X`) checking exact band-0 and band-1 normalizations.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.projectAutoMovieIrradianceProbe

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`projectAutoMovieIrradianceProbe`, `projectIrradianceProbe`, `LOBE`, `sphericalBasis`, `atan2Binary64`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `projectAutoMovieIrradianceProbe` (src/render/AutoMovieGeometryFilmShading.ts:141) is decided solely by the six cube-face radiance and back-face arrays and face resolution.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`projectAutoMovieIrradianceProbe`, `projectIrradianceProbe`, `LOBE`, `sphericalBasis`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: band-2 (9-term RGB, 27 floats) spherical harmonic projection with cosine-lobe convolution (`pi, 2*pi/3, pi/4`) cited to Ramamoorthi & Hanrahan (2001) eq. (8) and cube-map texel solid angle `atan2(xy, sqrt(x^2 + y^2 + 1))` cited to Sloan (2008) in src/internal/film-shading/projectIrradianceProbe.ts:11-20. Non-safe-integer or `< 1` `size`, face count `!== 6`, or short buffers throw `Error`; probes with back-face solid angle `> 2*pi` sr are flagged `valid: false`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts on an open uniform-radiance cube (`pi` lux), a back-facing invalid cube, and invalid size throwing.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`sampleAutoMovieIrradianceVolume`, `sampleIrradianceVolume`, `irradianceOf`, `sphericalBasis`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `sampleAutoMovieIrradianceVolume` (src/render/AutoMovieGeometryFilmShading.ts:161) is decided solely by the probe volume, query point and normal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`sampleAutoMovieIrradianceVolume`, `sampleIrradianceVolume`, `irradianceOf`, `sphericalBasis`, `hypotBinary64`) was read in full. Method: trilinear weighted interpolation over the 8 clamped lattice corners of valid Ramamoorthi & Hanrahan (2001) band-2 SH irradiance probes in src/internal/film-shading/sampleIrradianceVolume.ts:8-15. Non-positive/non-finite spacing, empty counts, non-finite coordinates, or zero valid probe weight return `[0, 0, 0]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts on mixed valid/invalid probe grids and all-invalid grids clamped outside bounds returning `[0, 0, 0]`.

- satisfied: true
