# src/templates/sport/equipment/AutoMovieArchetypeWaterPoloBall.ts#AutoMovieArchetypeWaterPoloBall.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment-b/declareWaterPoloBallPart.ts#declareWaterPoloBallPart`. That helper composes `src/internal/templates/sport-equipment-b/buildAssembly.ts#buildAssembly` with `AutoMovieArchetypeDraw` (`circumference`/`diameter` law, `wall` limit, `sizes: "published" | "specimen"` choice with nested `game` bands for `men`/`women` and rejection of explicit `game` on `specimen`), `AutoMovieArchetypeMeasure.product`, `AutoMovieArchetypeMeasure.sum`, `AutoMovieArchetypeMeasure.ratio`, `AutoMovieArchetypeLocalFrame.turns` and `AutoMovieArchetypeContact.grip`/`point`. The template imports only `@automovie/interface` and its own private helper; no legacy model or peer private helper is used. Authored `sizes`, `game`, `circumference`, `massKg`, `material`, `color`, `wall` and `drawing` inputs pass unchanged into a single hollow sphere leaf with `weight: { type: "measured", kg: massKg }`, `grip` and `top` contact sites and a `top` support port. The compiler, geometry and physics owners evaluate the sphere, draw rules, hollow shell, measured mass, bounds and findings; the helper performs no local domain solve, tolerance, store or input repair.

- satisfied: true
