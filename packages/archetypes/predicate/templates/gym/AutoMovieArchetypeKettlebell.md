# src/templates/gym/AutoMovieArchetypeKettlebell.ts#AutoMovieArchetypeKettlebell.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareKettlebellPart.ts#declareKettlebellPart`. That helper routes authored `height`, `diameter`, `handleDiameter`, `window`, optional flat `base` and `massKg` through `AutoMovieArchetypeDraw.draw` with symbolic `laws` for `radius`, `beside`, `hornRise` and (when `base !== false`) `footRadius` and `footDrop` using `{ type: "offset", distance: "radius", perpendicular: ..., sense: "positive" }`, mounting `castBell` via `AutoMovieArchetypePart.use` inside `AutoMovieArchetypePart.assemble` with `forwarded`. `castBell` emits one `bell` body via `declareStandingBodies` containing the allocated-weight `sphere` `body`, optional `foot` `roundRod`, density-weighted (`MATERIAL_DENSITIES.steel`) `handle` and symmetric `horn` `roundRod` solids, drawing-only `Corner` spheres, `dressOf(LOAD_DRESSES.kettlebell, ...)` drawings, `grip`/`leftGrip`/`rightGrip`/`leftHornGrip`/`rightHornGrip` span sites (using `HORN_RIGHT` constant quaternion for `-X` horn orientation), `declareMirrorSymmetry`, and `totalKg: massKg`. `@automovie/compiler` and `@automovie/geometry` solve the offset laws, sites, density mass and remaining allocated body mass.

- satisfied: true
