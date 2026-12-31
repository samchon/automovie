# src/templates/sport/field/AutoMovieArchetypeJumpPit.ts#AutoMovieArchetypeJumpPit.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declareJumpPitPart.ts#declareJumpPitPart`, emitting `board` (flush with the take-off line at `z = 0` via `near = -0.5 * boardWidth`, `SPORT_FIELD_DRAWINGS.jumpBoard`) and `sand` box leaves (with optional `pressed` entry in `rig.materials`) via `src/internal/templates/sport-field/buildAssembly.ts#buildAssembly` with level top surfaces at `y = 0`, density or allocated weights when `massKg` is supplied, and a `AutoMovieArchetypeDraw` declaration carrying `TR30.4`/`TR31.3`/`TR31.4` rules, positive board-depth and runway-crossing/sand-order constraints. Authored `kind` (`longJump` default reach `10`, `tripleJump` default gap `13` and reach `22`), `boardLength`, `boardWidth`, `boardDepth`, `gap`, `reach`, `width`, `sandDepth`, `massKg`, `pressed` and `colors` pass unchanged through `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame.turns` and `AutoMovieArchetypeContact.top`. All geometry, draw validation, mass evaluation and findings stay with the compiler and its geometry and physics owners.

- satisfied: true
