# src/templates/ground/AutoMovieEnvironmentGround.ts#AutoMovieEnvironmentGround.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareGround.ts`, which now passes the terrain, points and placed entries to public `Site.terrain` instead of constructing a second terrain layout. Its helper `src/internal/primitives/declareTerrainSpace.ts` calls public `Feature.terrain` and `Space.compose`. The earlier placement observations predate this shared declaration path. `src/templates/ground/AutoMovieEnvironmentGround.test.ts` checks seeded planting, cover and parcels. `Ground.compose adds a path and retains the named landmarks across edits` in `src/internal/test/editedSpaces.test.ts` now adds a path, reads its start anchor, and adds, removes and reorders landmarks against a fresh compiler.

In earlier checks the new path exposed its start anchor. After the landmark edits, each retained name matched a fresh compile.

The template assigns the space id to the layout, forwards the seed and declares one terrain entry named `ground`. It retains relief and surface fields, takes paths from the caller, and maps each point to one amenity. Each landmark references `["ground", "amenities", point.id]` and supplies its own content and optional mount. `places supplied loads and landmarks by their base ports` in `src/internal/test/relations.test.ts` checks the contact through the compiler. Its earlier placement result leaves the named landmark's draw and independent control after replacing one landmark unverified on the same revision.

- satisfied: false
