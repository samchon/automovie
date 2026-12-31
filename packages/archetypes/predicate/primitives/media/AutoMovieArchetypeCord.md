# src/primitives/media/AutoMovieArchetypeCord.ts#AutoMovieArchetypeCord.round

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`round` delegates once to `src/internal/primitives/cord/declareCordRound.ts#declareCordRound`, which builds one leaf through public `AutoMovieArchetypePart.leaf`. `src/internal/primitives/cord/cordPoints.ts#cordPoints` keeps each authored point or anchor in `element.shape.points`. `src/internal/primitives/cord/cordPointOf.ts#cordPointOf` maps a point tuple or vector record to `{ x, y, z }` and a plain local offset anchor to that offset, and returns `null` for every anchor that carries engine semantics so the compiler resolves it. `cordPoints` also adds `start` and `end` ports at the first and last resolvable ends. The authored `matter`, `radius`, `yields` and optional `drawing` pass unchanged into the leaf. Path shape, point resolution, yield law and physics response belong to `@automovie/geometry` and `@automovie/physics`. The public file imports only `@automovie/interface`, its own cord helpers and `IAutoMovieArchetypeSolid`.

- satisfied: true

# src/primitives/media/AutoMovieArchetypeCord.ts#AutoMovieArchetypeCord.flat

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`flat` delegates once to `src/internal/primitives/cord/declareCordFlat.ts#declareCordFlat`, which shares `cordPoints` and maps the rectangular section's `across` point through `cordPointOf`. Width, thickness, points, anchors, matter, yield law and optional drawing reach the leaf declaration unchanged. Shape construction and mass, fit and yield evaluation remain with `@automovie/geometry` and `@automovie/physics`; the builder has no numerical evaluation or hidden default.

- satisfied: true
