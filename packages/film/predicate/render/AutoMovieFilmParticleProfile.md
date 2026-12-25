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

No test calls this member through `@automovie/film`. Only tests under `src/internal/particle-profile/` call the internal function. Repair: test it through the public name, asserting each fault message and a passing profile.

- satisfied: false

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.cover

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared profile steps and the radius decide the cover.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Interpolation is the named shader `smoothstep`, `3t^2 - 2t^3`; outside the last step the cover is 0, as stated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/particle-profile/` call the internal function. Repair: test it through the public name, with unrelated profiles and radii on and between steps.

- satisfied: false

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.preparePlacement

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the resolved camera, the recipe's turn declaration and each particle's position, velocity, size and rotation decide the matrix.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Screen-aligned and velocity-aligned axial billboarding cite Akenine-Möller, Haines and Hoffman, "Real-Time Rendering" at `src/internal/particle-profile/prepareParticlePlacement.ts`, and document the degenerate `side === 0` fallback to the unstretched camera-facing basis.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/particle-profile/` call the internal function. Repair: test it through the public name, with unrelated cameras, velocities and rotations, including a particle along the sight line.

- satisfied: false

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the recipe's `profile` or `shape` mesh decides the profile; no particle kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Mean projected area cites Cauchy (1841) at `src/internal/particle-profile/readParticleProfile.ts`, and documents that closed non-convex meshes use the same `area / 4` formula (multiplicity-weighted mean projected area, an upper bound on the occluded silhouette area).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/particle-profile/` call the internal function. Repair: test it through the public name, with closed, open and indexed shapes of unrelated sizes.

- satisfied: false

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.prepareTransmittance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the camera, the particles, the declared profile and turn, and the queried point decide the share.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Disc composition cites Porter and Duff (1984) for multiplicative `1 - alpha` transmittance and Akenine-Möller, Haines and Hoffman, "Real-Time Rendering" for billboarded particle discs at `src/internal/particle-profile/prepareParticleTransmittance.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/particle-profile/` call the internal function. Repair: test it through the public name, with unrelated cameras, particle counts and sizes.

- satisfied: false
