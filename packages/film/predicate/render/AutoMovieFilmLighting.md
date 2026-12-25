# src/render/AutoMovieFilmLighting.ts#AutoMovieFilmLighting.override

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the staged light record and the override fields decide the result; the light kinds are the declared `IAutoMovieLight` union.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Field-by-field record folding; no computation and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmLighting.test.ts` calls `AutoMovieFilmLighting.override` through the public root on point, spot, directional and area lights.

- satisfied: true

# src/render/AutoMovieFilmLighting.ts#AutoMovieFilmLighting.transmittance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared fog, the depth and the ray length decide the share; no subject is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A medium follows the Beer-Lambert law along the ray, and a density-only fog follows three.js `FogExp2` (`exp(-(density * depth)^2)`), both cited with `@reference` at `src/internal/lighting/sceneFogTransmittance.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmLighting.test.ts` calls `AutoMovieFilmLighting.transmittance` through the public root over unrelated densities, absorbing/scattering media, camera-axis depths, distinct ray lengths and `null`/`undefined` fog.

- satisfied: true
