# src/templates/sport/AutoMovieArchetypeBasketballHoop.ts#AutoMovieArchetypeBasketballHoop.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBasketballHoop.part` delegates once to `src/internal/templates/basketball-hoop/declareBasketballHoopPart.ts#declareBasketballHoopPart`. The public file imports only `@automovie/interface` and its own helper. The helper composes `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeFinish` declarations for the backboard, bracket strut, torus ring, pattern-string net, collider, pole, rim/board/loop sites and mirror symmetry. All sizes, ring angles, loop sites and rim grip points are symbolic measure expressions; the loop site iteration names each declared loop without solving geometry. The only draw constraint restates the authored `hemLoops` fault with `AutoMovieArchetypeDraw.limitCount`. No geometry, mass, clearance or placement is evaluated locally, and authored values, colors, optional basket/pole/mesh (sheet yield pinned to rim `loop0..loopN` ports, carrying `hoop/strings` via a `carry` support port, with symbolic `open`) and faults pass unchanged to the compiler and Geometry.

- satisfied: true
