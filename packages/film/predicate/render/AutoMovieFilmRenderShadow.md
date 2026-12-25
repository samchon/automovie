# src/render/AutoMovieFilmRenderShadow.ts#AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the scene's light records, the shadow policy and the stated filters decide the profile; light kinds are declared data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Omnidirectional cube shadow maps (6 faces for point/area lights), default `"pcf"` percentage-closer filtering (Reeves, Salesin & Cook 1987), and `"vsm"` variance shadow maps (2 separable blur filter draws, Donnelly & Lauritzen 2006) are cited and documented at `packages/geometry/src/internal/shadow-admission/resolveShadowProfile.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

`src/render/AutoMovieFilmRenderShadow.test.ts` calls `AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile` through the public root over directional, spot, point, area and non-casting lights, null policy, PCF and VSM policies, and unsupported-filter refusals.

- satisfied: true
