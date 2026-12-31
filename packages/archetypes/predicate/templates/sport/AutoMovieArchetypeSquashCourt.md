# src/templates/sport/AutoMovieArchetypeSquashCourt.ts#AutoMovieArchetypeSquashCourt.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/squash-court/declareSquashCourtPart.ts#declareSquashCourtPart`. The public file imports only `@automovie/interface` and its own helper. The helper composes `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeFinish` declarations: five `box`/`extrusion` leaves, four point sites and fixed joins are named from authored parameters and defaults, using symbolic measure operations for derived positions and sizes. No geometry, mass, placement or collision value is evaluated, checked or repaired locally; the compiler and Geometry evaluate the draws, expressions, contacts, bounding masses and solid geometry and report any findings. The authored sizes, mass, colors and faulty values pass unchanged. Written units cases `src/templates/sport/AutoMovieArchetypeSquashCourt.test.ts#declares a squash court with its walls, tin and centred sites`, `#sizes the walls, tin and sites from stated dimensions and colors` and `#keeps physical dimensions, sites and ports in high detail while changing the drawing` cover default, stated and dual-detail behavior and remain unexecuted here.

- satisfied: true
