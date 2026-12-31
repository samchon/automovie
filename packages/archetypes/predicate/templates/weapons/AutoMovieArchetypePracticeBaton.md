# src/templates/weapons/AutoMovieArchetypePracticeBaton.ts#AutoMovieArchetypePracticeBaton.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/weapons/declarePracticeBatonPart.ts#declarePracticeBatonPart`, emitting a single `shaft` tube leaf via `src/internal/templates/weapons/buildAssembly.ts#buildAssembly` using `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame.facing` and `AutoMovieArchetypeContact.grip`/`point`. Authored `model` (`mp24` vs `mp26`), `length`, `diameter`, `hold`, `sweet`, `kg` and `colors.shaft` pass unchanged; mass uses `totalKg: kg ?? 0.45` with `{ type: "allocated" }` when `kg !== undefined || model === "mp24"` and `{ type: "density", kgPerM3: 900 }` otherwise. No local domain solve, tolerance, store or peer private import occurs; geometry, mass and findings remain with the compiler and its geometry and physics owners.

- satisfied: true
