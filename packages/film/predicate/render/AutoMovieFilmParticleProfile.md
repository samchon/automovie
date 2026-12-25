# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.DEFAULT

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

A fixed disc profile used when an effect recipe states none; it reads no subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The radii 0.28 and 0.5 (`src/internal/particle-profile/PARTICLE_PROFILE.ts:5-6`) state no origin. Repair: document 0.5 as the half extent and the source or choice behind 0.28.

- satisfied: false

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

Camera-facing and velocity-aligned (axial) billboarding at `src/internal/particle-profile/prepareParticlePlacement.ts` names no method or work. Repair: add `@reference` to the billboarding work it follows.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/particle-profile/` call the internal function. Repair: test it through the public name, with unrelated cameras, velocities and rotations, including a particle along the sight line.

- satisfied: false

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the recipe's `profile` or `shape` mesh decides the profile; no particle kind is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The projected area uses "Cauchy's formula" (`src/internal/particle-profile/readParticleProfile.ts`) without the work, and applies the closed convex quarter to every closed shape. Repair: cite the work and state what a closed non-convex shape yields.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/particle-profile/` call the internal function. Repair: test it through the public name, with closed, open and indexed shapes of unrelated sizes.

- satisfied: false

# src/render/AutoMovieFilmParticleProfile.ts#AutoMovieFilmParticleProfile.prepareTransmittance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the camera, the particles, the declared profile and turn, and the queried point decide the share.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Discs are composed by the product of `1 - opacity` (`src/internal/particle-profile/prepareParticleTransmittance.ts`), the alpha "over" law, and placed by billboarding, with neither work named. Repair: add `@reference` for both (Porter and Duff 1984 for the composition).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No test calls this member through `@automovie/film`. Only tests under `src/internal/particle-profile/` call the internal function. Repair: test it through the public name, with unrelated cameras, particle counts and sizes.

- satisfied: false
