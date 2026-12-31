# src/templates/sport/equipment/AutoMovieArchetypeLandingMat.ts#AutoMovieArchetypeLandingMat.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareLandingMatPart.ts#declareLandingMatPart`, composing `bed` and optional `leftPad`/`rightPad` front pads (when `frontPads === true`) via `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeFinish`. Rigid mats carry the welded foam-block finish; mats with `foam` emit `yields: { type: "squeeze", ... }` instead of a rigid finish. Exposes `top` face site and `totalKg`. All dimensions, foam parameters and colors pass unchanged to `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
