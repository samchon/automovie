# src/templates/props/AutoMovieArchetypeAccessoryWearable.ts#AutoMovieArchetypeAccessoryWearable.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeAccessoryWearable.part` delegates directly to `declareBeltPart` in `src/internal/templates/accessory-wearable/accessory-wearable/declareBeltPart.ts` with `params` and `REFERENCE`. All private helpers live under `src/internal/templates/accessory-wearable/`, composing `@automovie/interface` types and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch` without importing any other builder's private files or legacy models.

`declareBeltPart` passes `params` (`width`, `buckleWidth`, `thickness`, `pinTravel`, `length`, `waist`, `lap`, `sheet`, `colors`, `buckle`, `loop`, `tongue`, `kg`) through `ownSizes` (selecting authored values or reference values and keeping `reference.mass` only when no size, `buckle`, `loop`, `tongue`, or `waist` override changes it) into `declareObjectPart` and `withDraw`. Strap, buckle, pin, and keeper solids are declared as loft, extrusion, and rod pieces dressed via `dressPieces`/`BELT_DRESS` and `PIN_DRAWING`. The `pinHinge` hinge joint spans `[0, pinTravel]` with sites `buckle`, `pin`, `tongueTip`, `strapLoops`, and `wear`. When `waist` is supplied without `sheet`, `beltClosure` emits a free wrap bend (`closing`) with 5 halvings carrying `keeper` and a `closed` share channel; when `sheet` is supplied, `strap` carries the measured sheet yield along `"x"` without the wrap bend. `beltDraw` emits the `accessoryWearable` draw with `ACCESSORY_UNITS`, `ACCESSORY_LIMITS` (excluding `mass`), linear buckle/keeper/waist constraints, and, when `waist` is supplied, an ellipse-outline `solve` law for `waistRound` and symbolic `length` formula using `Math.PI` only as an AST literal.

The Model Compiler and geometry/physics engines evaluate `waistRound`, `length`, loft/extrusion meshes, wrap bend travel, sheet drape, mass allocation, and constraint findings; no local solve, tolerance, fallback repair, or store runs in this template. Inactive `waist`, `sheet`, and `closure` branches are omitted cleanly.

- satisfied: true
