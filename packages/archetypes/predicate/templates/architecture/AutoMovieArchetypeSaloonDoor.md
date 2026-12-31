# src/templates/architecture/AutoMovieArchetypeSaloonDoor.ts#AutoMovieArchetypeSaloonDoor.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSaloonDoor.part` delegates once to `src/internal/templates/saloon-door/declareSaloonDoorPart.ts#declareSaloonDoorPart` and reads static tables from `src/internal/templates/saloon-door/SALOON_DOOR_CONSTANTS.ts` (single export `SALOON_DOOR_CONSTANTS`). The public template and its two-file helper folder import only `@automovie/interface` types, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeFinish`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`), and the sibling constants file, using `import type` for `AutoMovieArchetypeSaloonDoor` with zero runtime cycles, zero cross-template imports, zero legacy `part-templates/` wrappers, and no `Math.*`.

`declareSaloonDoorPart` merges authored `build` and `spring` overrides over `SALOON_DOOR_BUILD`, defaults `color` to `SALOON_DOOR_COLOR`, respects `sizes: "published" | "specimen"` with `SALOON_DOOR_OPENINGS[params.size ?? "32in"]`, `SALOON_DOOR_BANDS`, `SALOON_DOOR_UNITS`, and explicit open-minimum limits, and declares an empty `body` frame exposing `mount` and `passage`, opposite-signed `leftLeaf` and `rightLeaf` double-acting hinge leaves with `AutoMovieArchetypeFinish.eased` drawings, riding `leftPush` / `rightPush` pad sites, mirror symmetry, rig coordinates, and loose references over symbolic `AutoMovieArchetypeMeasure` expressions. Geometry, placement, mass allocation, spring swing, detail meshing, and findings belong to the compiler and geometry/kinematics/physics owners.

- satisfied: true
