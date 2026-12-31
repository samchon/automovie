# src/templates/props/AutoMovieArchetypeCrutch.ts#AutoMovieArchetypeCrutch.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCrutch.part` delegates directly to `declareCrutchPart` in `src/internal/templates/crutch/aid-parts/declareCrutchPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/crutch/`, composing `@automovie/interface`, public `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` (via `aidContact`), `AutoMovieArchetypeSketch`, and public `AutoMovieArchetypeFrame` (via `declareTubularAid`).

`declareCrutchPart` merges `reference`, `CRUTCH_PUBLISHED`, and `publishedSize(CRUTCH_BANDS.height)` via `ownSizes` (dropping `reference.mass` when sizes, `tubeWall`, or `handle` change). It declares the rubber foot (`rubberFoot`), hollow aluminium shaft, inclined `cuffPost` (`rodBetween`), upright `cuffStem`, turned half-arc plastic `cuff` with swept high-detail `FALL` elliptical finish profile, and either the stock handle or caller-supplied `params.handle` slot via `aidHandle`. `declareTubularAid` wraps the base frame with draw bindings (`height`, `shaft`, `cuffSection`, `tubeWall`, `baseRadius`, `baseHeight`, `rise`, `topSetback`, `cuffDiameter`, plus stock handle bindings when used) and linear constraints for bore, foot clearance, lip surround, and post rise. When a custom `handle` slot is passed, `AutoMovieArchetypeFrame.part` mounts it at `handleSocket` with capability demand `{ mount: "base", sites: { grip: {} } }`.

The Model Compiler and geometry/physics engines evaluate solids, swept finish profiles, mass allocation, slot binding, and fit findings; no local solving, tolerances, hidden repairs, or stores run here.

- satisfied: true
