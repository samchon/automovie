# src/templates/props/AutoMovieArchetypeInfusionStand.ts#AutoMovieArchetypeInfusionStand.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeInfusionStand.part` delegates directly to `declareInfusionStandPart` in `src/internal/templates/infusion-stand/hand-prop-parts/declareInfusionStandPart.ts`. All private helpers live exclusively under `src/internal/templates/infusion-stand/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareInfusionStandPart` resolves `diameter`, `width`, `mass`, and `build` (`INFUSION_STAND` merged with `params.build`) via `ownSizes` (dropping `baseKg` whenever base sizes, legs, or castor/wheel options change). Symbolic `infusionStandMeasures` computes AST expressions for hub, axle, swivel, fork, wheel, bore, and hook positions. One `spoke` assembly (leg, wheel, yoke, arm, pin, `castorSwivel`/`castorRoll` endless hinges, `castorRoad` band, and `swivel`/`axle` ports) is repeated once via `course: { shape: { type: "circle" }, count: stand.legs }`. One `wire` hook assembly is repeated once via `course: { shape: { type: "circle" }, count: stand.hooks, least: 0 }`. The `post` mounts `feet` and `hooks` with sliding `extension` joint and wraps the base with `infusionStand` draw (`units`, `authoredLimits`, `infusionStandFits`).

The Model Compiler and geometry/physics engines evaluate circular courses, per-copy ports/controls/bands/sites, solid geometry, mass allocation, and constraint findings; no local solving, tolerances, hidden repairs, or stores occur. Repeated legs and hooks are each declared once.

- satisfied: true
