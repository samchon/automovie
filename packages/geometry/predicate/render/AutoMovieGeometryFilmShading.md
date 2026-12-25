# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieIrradianceGrid

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `autoMovieIrradianceGrid` holds 4 declarations (69 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryFilmShading.ts:29 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `autoMovieIrradianceGrid` holds 4 declarations (69 lines) and was not read in full. 1 of 4 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/mesh-topology/weldDistance.ts:15). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts on an asymmetric bounding box and spacing, verifying exact axis counts and probe count.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieIrradianceOf

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `autoMovieIrradianceOf` holds 10 declarations (113 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryFilmShading.ts:57 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `autoMovieIrradianceOf` holds 10 declarations (113 lines) and was not read in full. 1 of 10 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/film-shading/irradianceOf.ts:20), `0.282095` (src/internal/film-shading/sphericalBasis.ts:7), `0.488603` (src/internal/film-shading/sphericalBasis.ts:8), `1.092548` (src/internal/film-shading/sphericalBasis.ts:11) (13 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts across orthogonal, non-unit, and oblique receiver directions on a uniform-radiance probe.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.autoMovieSliceVisibility

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `autoMovieSliceVisibility` holds 40 declarations (460 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryFilmShading.ts:89 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `autoMovieSliceVisibility` holds 40 declarations (460 lines) and was not read in full. 7 of 40 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/film-shading/sliceVisibility.ts:14), `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36), `0x413921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:42), `0.5` (src/internal/binary64/binary64Operations/reduceAngle.ts:43) (120 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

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

Unproven. The call closure of `projectAutoMovieIrradianceProbe` holds 31 declarations (331 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryFilmShading.ts:141 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `projectAutoMovieIrradianceProbe` holds 31 declarations (331 lines) and was not read in full. 5 of 31 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `6` (src/internal/film-shading/projectIrradianceProbe.ts:17), `27` (src/internal/film-shading/projectIrradianceProbe.ts:19), `4` (src/internal/film-shading/projectIrradianceProbe.ts:26), `9` (src/internal/film-shading/projectIrradianceProbe.ts:51) (44 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts on an open uniform-radiance cube (`pi` lux), a back-facing invalid cube, and invalid size throwing.

- satisfied: true

# src/render/AutoMovieGeometryFilmShading.ts#AutoMovieGeometryFilmShading.sampleAutoMovieIrradianceVolume

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `sampleAutoMovieIrradianceVolume` holds 12 declarations (188 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/render/AutoMovieGeometryFilmShading.ts:161 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `sampleAutoMovieIrradianceVolume` holds 12 declarations (188 lines) and was not read in full. 2 of 12 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/film-shading/irradianceOf.ts:20), `0.282095` (src/internal/film-shading/sphericalBasis.ts:7), `0.488603` (src/internal/film-shading/sphericalBasis.ts:8), `1.092548` (src/internal/film-shading/sphericalBasis.ts:11) (13 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/render/AutoMovieGeometryRender.test.ts on mixed valid/invalid probe grids and all-invalid grids clamped outside bounds returning `[0, 0, 0]`.

- satisfied: true
