# src/templates/props/AutoMovieArchetypeJewelrySmall.ts#AutoMovieArchetypeJewelrySmall.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeJewelrySmall.part` delegates directly to `declareJewelrySmallPart` in `src/internal/templates/jewelry-small/jewelry-small/declareJewelrySmallPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/jewelry-small/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareJewelrySmallPart` dispatches by `params.kind` (default `"earring"`) to only the active builder:
- `earring`: glass `stone` sphere, steel `drop` rod, torus `hoop`, hinge `dropSwing` (`[-swing, swing]`), dressed via `JEWELRY_DRESS`, exposing `leftLobeWear`/`rightLobeWear` and `grip`.
- `bracelet`: single steel torus `bangle` exposing `wristWear` and `grip`.
- `decorativeHairpin`: two `rodBetween` prongs (`leftProng`, `rightProng`) and glass `ornament` sphere dressed via `JEWELRY_DRESS`, exposing `hairWear` and `grip`.

All sizing uses `ownSizes` and symbolic `MEASURE` expressions; geometry, hinge motion, mass allocation, and site frames are evaluated by the Model Compiler and geometry/physics engines. Inactive kinds are not constructed.

- satisfied: true
