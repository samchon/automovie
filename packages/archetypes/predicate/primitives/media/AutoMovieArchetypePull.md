# src/primitives/media/AutoMovieArchetypePull.ts#AutoMovieArchetypePull.part

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`part` selects the flat or wall declaration shape and delegates to `src/internal/primitives/pull/declarePullPart.ts#declarePullPart` or `src/internal/primitives/pull/declareWallPullPart.ts#declareWallPullPart`. The flat builder composes the public bar, contact and measure primitives: post spacing, bar mount, post mounts and clear grip length are symbolic expressions made with public `AutoMovieArchetypeMeasure` operations, and the two posts are repeated with keyed public part copies. The wall builder maps authored local points through `pullPointOf.ts`, passes `surfaceEnds`, radius, matter and grip through to one path leaf, and lets the compiler cast the end rays against named sibling surfaces. The optional `post` and grip radius defaults are documented optional-field defaults, not input repairs. Placement, path and surface termination, grip frames, mass and contact evaluation belong to `@automovie/geometry` and the compiler; no geometry, solve or tolerance exists in the builders, which use only shared interface types and public primitives.

- satisfied: true
