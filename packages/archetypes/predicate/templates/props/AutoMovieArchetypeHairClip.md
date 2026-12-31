# src/templates/props/AutoMovieArchetypeHairClip.ts#AutoMovieArchetypeHairClip.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHairClip.part` delegates directly to `declareHairClipPart` in `src/internal/templates/hair-clip/hair-clip/declareHairClipPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/hair-clip/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareHairClipPart` dispatches by `params.kind` to only the active branch:
- `clawClip` (default): `barrel`, left/right tooth path arcs and connecting `beam` bars (located via symbolic `ellipsePoint`), left/right `wing` boxes with local `clawClipWing` `distance` draw law, coupled opposite hinges `jawAngle` and follower `jawAngleRight` (`geared`), `sidesAlike` symmetry, `dressPieces`/`HAIR_CLIP_DRESS`, and `wear`/`leftGrip`/`rightGrip` sites, wrapped by `withDraw` with `CLAW_CLIP_DRAW` and `HAIR_CLIP_LIMITS.clawClip`.
- `bobbyPin`: crimped `wire` path with optional `spreadBend` free bend and `spread` channel, `grip`/`tip` sites, wrapped by `withDraw` with `bobbyPinDraw(crimps)`.
- `headband`: elliptical `arch` path (endpoints via symbolic `ellipsePoint`), `sidesAlike` tip symmetry or optional `spreadBend` free bend and `spread` channel, `leftTip`/`rightTip`/`wear` sites, wrapped by `withDraw`.

All trigonometric projections, `distance` laws, bend evaluations, gear couplings, mass allocations, and findings are evaluated by the Model Compiler and geometry/physics engines; `Math.PI` is used only as an AST literal. Inactive kinds and omitted `spread` bends are not emitted.

- satisfied: true
