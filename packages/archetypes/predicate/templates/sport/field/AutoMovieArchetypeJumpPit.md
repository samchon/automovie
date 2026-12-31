# src/templates/sport/field/AutoMovieArchetypeJumpPit.ts#AutoMovieArchetypeJumpPit.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declareJumpPitPart.ts#declareJumpPitPart`, emitting `board` (flush with the take-off line at `z = 0` via `near = -0.5 * boardWidth`, `SPORT_FIELD_DRAWINGS.jumpBoard`) and `sand` box leaves (with optional `pressed` entry in `rig.materials`) via `src/internal/templates/sport-field/buildAssembly.ts#buildAssembly` with level top surfaces at `y = 0` and density weights (`500` and `1600` kg/m³). Authored `kind` (`longJump` default reach `10`, `tripleJump` default reach `22`), `boardLength`, `boardWidth`, `boardDepth`, `gap`, `reach`, `width`, `sandDepth`, `pressed` and `colors` pass unchanged through `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeLocalFrame.turns` and `AutoMovieArchetypeContact.top`. All geometry, mass evaluation and findings stay with the compiler and its geometry and physics owners.

- satisfied: true
