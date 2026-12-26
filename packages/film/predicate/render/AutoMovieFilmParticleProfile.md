# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.DEFAULT

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A fixed disc profile used when an effect recipe states none; it reads no subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`src/internal/particle-profile/PARTICLE_PROFILE.ts` documents `0.5` as the unit quad half-extent (maximum inscribed disc radius) and `0.28` as the chosen 56% soft-rim core radius in dimensionless quad-extent shares for any positive particle size.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`packages/render/src/internal/particle-shape/particleShape.test.ts` takes it from `@automovie/film`, asserts the shader text it yields and installs it on basic, standard, normal and depth materials.

- satisfied: true

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.fault

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared profile steps decide the message.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Range and order checks; the bounds 0..0.5 and 0..1 are the shares the profile is defined in.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmParticleProfile.test.ts` calls `AutoMovieFilmParticleProfile.fault` through the public root, asserting `null` on `DEFAULT` and each fault message (empty, radius > 0.5, cover > 1, non-increasing step radius).

- satisfied: true

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.cover

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared profile steps and the radius decide the cover.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Interpolation is the named shader `smoothstep`, `3t^2 - 2t^3`; outside the last step the cover is 0, as stated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmParticleProfile.test.ts` calls `AutoMovieFilmParticleProfile.cover` through the public root with `DEFAULT` and a ring profile on, between and beyond steps.

- satisfied: true

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.preparePlacement

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the resolved camera, the recipe's turn declaration and each particle's position, velocity, size and rotation decide the matrix.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Screen-aligned and velocity-aligned axial billboarding cite Akenine-Möller, Haines and Hoffman, "Real-Time Rendering" at `src/internal/particle-profile/prepareParticlePlacement.ts`, and document the degenerate `side === 0` fallback to the unstretched camera-facing basis.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmParticleProfile.test.ts` calls `AutoMovieFilmParticleProfile.preparePlacement` through the public root with two unrelated cameras, stretched velocity, explicit particle rotation and a particle flying along the sight line.

- satisfied: true

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the recipe's `profile` or `shape` mesh decides the profile; no particle kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Mean projected area cites Cauchy (1841) at `src/internal/particle-profile/readParticleProfile.ts`, and documents that closed non-convex meshes use the same `area / 4` formula (multiplicity-weighted mean projected area, an upper bound on the occluded silhouette area).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmParticleProfile.test.ts` calls `AutoMovieFilmParticleProfile.read` through the public root with the default profile, an indexed open rectangle and a non-indexed closed tetrahedron.

- satisfied: true

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.prepareTransmittance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the camera, the particles, the declared profile and turn, and the queried point decide the share.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Disc composition cites Porter and Duff (1984) for multiplicative `1 - alpha` transmittance and Akenine-Möller, Haines and Hoffman, "Real-Time Rendering" for billboarded particle discs at `src/internal/particle-profile/prepareParticleTransmittance.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmParticleProfile.test.ts` calls `AutoMovieFilmParticleProfile.prepareTransmittance` through the public root with an overhead camera, zero and multiple particles of unrelated sizes and opacities, and offset query rays.

- satisfied: true
