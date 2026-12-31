# src/templates/sport/equipment/AutoMovieArchetypeGlove.ts#AutoMovieArchetypeGlove.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareGlovePart.ts#declareGlovePart`, composing a `AutoMovieArchetypeDraw` block (`rules: "official" | "free"` with OBR 3.04/3.06/Appendix 4 limits, `tipShare`/`foldAngle`/`width` limits, finger/web/leather/pocket constraints, and `kind`/`stalls` choices rejecting absent finger lengths), the `palm` assembly (`glove`, `back`, `strap`, `outerEdge`, `innerEdge`, chamfered hollow finger stalls with tips using `fingers` for catcher mitts, `hand` and `pocket` sites) and hinged `thumbSide` assembly (`thumbPalm`, `thumbBack`, `thumbHeel`, `thumbEdge`, `crotch`, angled thumb stall with tip, and counted `webStraps` lofted across the bevel) via `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeFinish`. Both `fielder` and `catcher` kinds, `left`/`right` handedness, symbolic `thumbLean` (`atan((webTop - webBottom) / webDepth)`), `fold` hinge and `totalKg` pass unchanged to `@automovie/compiler` and `@automovie/geometry` for draw validation, geometry, hinge evaluation, count validation and mass allocation.

- satisfied: true
