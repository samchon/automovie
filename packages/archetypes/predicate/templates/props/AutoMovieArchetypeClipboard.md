# src/templates/props/AutoMovieArchetypeClipboard.ts#AutoMovieArchetypeClipboard.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeClipboard.part` delegates directly to `declareClipboardPart` in `src/internal/templates/clipboard/hand-prop-parts/declareClipboardPart.ts`. All private helpers live exclusively under `src/internal/templates/clipboard/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareClipboardPart` resolves `CLIPBOARD_CLIP`, `clipKick` (default `0`), and `STATIONERY_DRAW_MODELS.clipboard[params.model ?? "56055"]` through `ownSizes` (dropping catalogue mass when overridden), and merges `CLIPBOARD_COLORS`. Using symbolic `MEASURE`, `quotient`, and `scaled` expressions, it declares the covered-paper `board` box (`kgPerM3: COVERED`), extruded steel `clip` with rolled-bead high-detail `outlineForm`, and left/right steel `cheek` boxes dressed via `dressPieces`/`CLIPBOARD_DRESS`. The `clip` hinge joint spans `[0, 180]` with a stop declaration against the board plane at `y = thickness`. Sites declare `grip`, `face`, `clipLever`, and `clipJaw`.

The Model Compiler and geometry/physics engines evaluate extrusion/outline geometry, hinge stop geometry, mass allocation, and site frames; no local solving, tolerances, hidden repairs, or stores run here. `TO_FAR_EDGE` uses exact unit quaternion constant `[0, Math.SQRT1_2, 0, Math.SQRT1_2]`.

- satisfied: true
