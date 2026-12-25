# src/render/AutoMovieFilmLighting.ts#AutoMovieFilmLighting.override

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the staged light record and the override fields decide the result; the light kinds are the declared `IAutoMovieLight` union.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Field-by-field record folding; no computation and no constant.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmLighting.test.ts` imports `applyLightOverride` and `resolveShotLighting` from `src/internal`, not this public name from `@automovie/film`. Repair: call `AutoMovieFilmLighting.override` through the public root on the existing point, spot, directional and an area light.

- satisfied: false

# src/render/AutoMovieFilmLighting.ts#AutoMovieFilmLighting.transmittance

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the declared fog, the depth and the ray length decide the share; no subject is read.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A medium follows Beer and Lambert, which is named, but the density-only squared exponential law at `src/internal/lighting/sceneFogTransmittance.ts:23-24` names no work (it is the three.js `FogExp2` law). Repair: add `@reference` to that shader there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Through `@automovie/film` only `packages/render/src/internal/environment-lighting/applySceneFog.test.ts` calls it, once, with one medium and one ray; `sceneFogTransmittance.test.ts` imports the internal function. Repair: test the public name over unrelated densities, media, depths, ray lengths and the null fog.

- satisfied: false
