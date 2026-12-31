# src/templates/architecture/AutoMovieArchetypeSectionalDoor.ts#AutoMovieArchetypeSectionalDoor.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSectionalDoor.part` delegates once to `src/internal/templates/sectional-door/declareSectionalDoorPart.ts#declareSectionalDoorPart` and reads static tables from `src/internal/templates/sectional-door/SECTIONAL_DOOR_CONSTANTS.ts` (single export `SECTIONAL_DOOR_CONSTANTS`). The public template and its two-file helper folder import only `@automovie/interface` types, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeFinish`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`), and the sibling constants file, using `import type` for `AutoMovieArchetypeSectionalDoor` with zero runtime cycles, zero cross-template imports, zero legacy `part-templates/` wrappers, and no `Math.*`.

`declareSectionalDoorPart` merges authored `build` (including `handle`) and `colors` overrides over `SECTIONAL_DOOR_BUILD` and `SECTIONAL_DOOR_COLORS`, declares curved overhead track extrusions, `mount` port, `passage` aperture site, and a repeated `panel` / `grip` `course` assembly driven by the `lift` channel and gated by `enabled` when `panels > 0`, with `AutoMovieArchetypeFinish.eased` drawings and handle-fit draw constraints over symbolic `AutoMovieArchetypeMeasure` expressions. Repeated panels are stated once via `course`, inactive exports are gated on `enabled`, and geometry, placement, track travel, mass, clearance, and constraint findings belong to the compiler and geometry/physics owners.

- satisfied: true
