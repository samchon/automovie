# src/templates/ground/AutoMovieEnvironmentGround.ts#AutoMovieEnvironmentGround.compose

## @evidence .agents/skills/contracts/clauses.md#api-composition

`compose` calls `src/internal/templates/declareGround.ts`, which uses only public `Site.terrain`. The ground is one entry named `ground` with the author's relief, surface, features and paths. Each landmark contributes its point as one amenity and its content as one entry with the same id. That entry stands on `["ground", "amenities", point.id]`, optionally by a named mount of its own.

The relation is the shared name. The builder reads no height and derives no contact point. `terrainPatches.ts` in Geometry publishes the point on the relief as a tuple of separate names, so a slash inside an id stays part of it. Moving the point or the relief carries the landmark along.

Seed, frame, axes, choices and location reach the layout only when stated. The frame turns the terrain, its paths and its landmarks together. A landmark's `when` and `location` belong to its entry. The condition removes the object and leaves the named point. A second point with one id reaches the compiler unchanged. `terrainPatches.ts` refuses it, and `readEnvironmentSource.ts` reports the second active entry as `duplicate`.

A landmark whose content has no model is reported at its entry, while the ground and the other landmarks stand. The content is the caller's in every case, so nothing here depends on what kind of place it is.

`src/templates/ground/AutoMovieEnvironmentGround.test.ts` checks seeded planting, cover and parcels. `Ground.compose adds a path and retains the named landmarks across edits` in `src/internal/test/editedSpaces.test.ts` edits paths and landmarks. `places supplied loads and landmarks by their base ports` in `src/internal/test/relations.test.ts` checks the contact. In `src/internal/test/conditionalLayouts.test.ts`, `Ground.compose removes a conditional landmark, keeps its point and turns both with the layout` covers the frame and the condition. `Ground.compose reports an unknown axis and a repeated landmark and keeps the literal names beside them` covers the faults and an id with a slash.

The five layout fields and two landmark fields are traced to their readers, which settles the clause. None of these cases has run, and independent review and CI come after them.

- satisfied: true
