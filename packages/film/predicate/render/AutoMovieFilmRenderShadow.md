# src/render/AutoMovieFilmRenderShadow.ts#AutoMovieFilmRenderShadow.resolveAutoMovieShadowProfile

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the scene's light records, the shadow policy and the stated filters decide the profile; light kinds are declared data.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Cube shadow maps (6 faces) and variance shadow maps (2 filter draws), at `packages/geometry/src/internal/shadow-admission/resolveShadowProfile.ts:39-40`, name no work. Repair: add `@reference` there for both, and state why `"pcf"` is the default (`:22`).

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No film test calls this member; only `packages/geometry/src/internal/shadow-admission/resolveShadowProfile.test.ts` tests the owner. Repair: test the public name over unrelated light sets and policies.

- satisfied: false
