# src/templates/sport/AutoMovieArchetypeSquashCourt.ts#AutoMovieArchetypeSquashCourt.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSquashCourt.part` delegates once to `src/internal/templates/squash-court/declareSquashCourtPart.ts#declareSquashCourtPart`. The public file imports only `@automovie/interface` and its own helper. The helper composes `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeFinish` declarations: five `box`/`extrusion` leaves, four point sites and fixed joins are named from authored parameters and defaults, using symbolic measure operations for derived positions and sizes. No geometry, mass, placement or collision value is evaluated, checked or repaired locally; the compiler and Geometry evaluate the draws, expressions, contacts, bounding masses and solid geometry and report any findings. Authored sizes, mass, colors and faulty values pass unchanged.

- satisfied: true
