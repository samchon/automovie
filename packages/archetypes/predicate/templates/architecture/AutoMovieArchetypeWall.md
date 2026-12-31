# src/templates/architecture/AutoMovieArchetypeWall.ts#AutoMovieArchetypeWall.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWall.part` delegates once to `src/internal/templates/wall/declareWallPart.ts#declareWallPart` and reads static tables from `src/internal/templates/wall/WALL_CONSTANTS.ts` (single export `WALL_CONSTANTS`). The public template and its two-file helper folder import only `@automovie/interface` types, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`), and the sibling constants file, using `import type` for `AutoMovieArchetypeWall` with zero runtime cycles, zero cross-template imports, zero legacy `part-templates/` wrappers, and no `Math.*`.

`declareWallPart` resolves `kind` (default `"full"`), `form` (`WALL_FORMS[kind]`), `color` (`WALL_COLOR`), `source: "published" | "specimen"`, and optional `breach` block dimensions (`WALL_MASONRY_MODULE`), declaring `height`, `length`, `thickness`, `mass`, and conditional `blockLength`, `blockHeight`, and `fractureEnergy` with `WALL_UNITS` and explicit open-minimum limits. Without `breach`, it emits one box solid with the `COPING_REVEAL` slab finish drawing; with `breach`, it emits a symbolic half-bond `pattern`/`lattice` masonry solid with `loose` breach outline and `truncate` chamfer drawing. It exposes `mount`, `face`, `top`, and conditionally `seat` (`form.seat`), `fragments` (`each: "loose"` when `breach`), and `flight.outcome.fracture` (when `fractureEnergy`). Geometry, courses, mass, fracture outcomes, and findings belong to the compiler and geometry/physics owners.

- satisfied: true
