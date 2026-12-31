# src/templates/props/AutoMovieArchetypePotteryWheel.ts#AutoMovieArchetypePotteryWheel.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` forwards authored dimensions, mass and colours to `src/internal/templates/potterywheel/declarePotteryWheelPart.ts#declarePotteryWheelPart`. The helper composes a public `AutoMovieArchetypeTurned.solid` stand, a sub-assembly carrying the turned wheel `head` (with `mark` site), ceramic `lump` and clay `wall` built via `AutoMovieArchetypeFormMorph.part` driven by the `raise` control with thin-bore wall formula preserving clay cross-section as height rises, and mounts the wheel sub-assembly on the stand with an `"endless"` public `AutoMovieArchetypePart.hinge` (`controls.head`). Wet-clay density (`1800` kg/m³) or allocated `totalKg` and explicit `head`, `mark`, `outside`, `inside` sites are emitted cleanly with no local geometry, mass or placement calculation and no legacy or private helper import. The compiler and engine evaluate solids, endless rotation, morph interpolation, matter and sites.

- satisfied: true
