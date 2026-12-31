# src/templates/nature/AutoMovieArchetypeGrass.ts#AutoMovieArchetypeGrass.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/grass/declareGrassPart.ts#declareGrassPart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeBlock`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It declares flat `AutoMovieArchetypeBlock` leaf blades and turned flowering culms carrying tapered `raceme` tips (length `form.raceme * height`), each hinged at its foot on `root` with `blade${i}` and `culm${i}` joint controls (no standalone channels). `draw.limits` validates `height`, `width`, `blade`, `bladeWidth`, `mass`, `blades` (`1..64`), `culms` (`1..64`) and `raceme` in `(0, 1)`, and zero members are emitted for out-of-range or non-integer counts. Symbolic `AutoMovieArchetypeMeasure` expressions pass unchanged to Geometry and the compiler for evaluation.

- satisfied: true
