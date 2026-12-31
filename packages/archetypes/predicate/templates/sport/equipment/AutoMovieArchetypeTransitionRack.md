# src/templates/sport/equipment/AutoMovieArchetypeTransitionRack.ts#AutoMovieArchetypeTransitionRack.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareTransitionRackPart.ts#declareTransitionRackPart`, composing the horizontal `bar` tube (with beaded-bar finish) and four A-frame `strut` legs (`left_front`, `left_back`, `right_front`, `right_back`) angled from `axisY` down to `legR` at symbolic `footSpread` via `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeFinish`. Exposes `bar` face site and `totalKg`. All dimensions and colors pass unchanged to `@automovie/compiler` and `@automovie/geometry`.

- satisfied: true
