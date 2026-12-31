# src/templates/sport/equipment/AutoMovieArchetypeRacket.ts#AutoMovieArchetypeRacket.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareRacketPart.ts#declareRacketPart`, composing `handle`, optional `throat` (`shaft` strut or `split` frame cutout with symbolic `armLength` `throat` site), and head leaves across all five sports (`tennis`, `badminton`, `squash`, `tableTennis`, `padel`) and three builds (`strung` hollow frame + transparent collider + `pattern` `strings` weave, `blade` wood + `frontRubber`/`backRubber`, `core` pierced `holeGrid`) via `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeFinish`. Exposes `grip`, `face`, `sweetSpot` and split `throat` sites with `totalKg`. All parameters, counts and colors pass unchanged to `@automovie/compiler` and `@automovie/geometry` for extrusion, pattern generation, trig evaluation and mass allocation.

- satisfied: true
