# src/templates/sport/field/AutoMovieArchetypeStartingBlock.ts#AutoMovieArchetypeStartingBlock.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-field/declareStartingBlockPart.ts#declareStartingBlockPart`, declaring a `AutoMovieArchetypeDraw` block (tilt/setback limits, `railHeight`/`rearAngle` laws, and `model` choice across `PBS-01`, `PBS15-02-W` and `specimen` authored limits), the toothed `rail` (`startingRail` finish), a counted `groups` sequence of `spike` leaves (`least: 0`, `spikeTip` finish) mounted along the rail through per-spike `spikeMount{spike}` frames, and two sliding child assemblies (`frontClamp`, `rearClamp`). Each clamp assembly joins `clamp` (`sheetY`), `plate` (`sheetZ`) and `cover` (`footFace`) onto a `clampFrame` whose base port aligns with the rail's slide axis (`frontSlide`, `rearSlide`), tilting both `plate` and `cover` by `-angle` / `-rearAngle` and offsetting their edge by symbolic `deep * cos(lean)` via `AutoMovieArchetypeMeasure`. Public `front` and `rear` pad sites reside on the tilted covers. All dimensions, angles, counts and colors pass unchanged to `@automovie/compiler` and `@automovie/geometry` for draw validation, placement, slide travel, count validation and mass allocation.

- satisfied: true
