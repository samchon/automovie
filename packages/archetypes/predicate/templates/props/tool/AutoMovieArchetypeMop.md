# src/templates/props/tool/AutoMovieArchetypeMop.ts#AutoMovieArchetypeMop.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/mop/declareMopPart.ts#declareMopPart`. The helper imports only `@automovie/interface` and public `AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart` and `AutoMovieArchetypeTurned`. It composes a swivelling `padUnit` with real `tilt` and `roll` hinge joints, a turned shaft (or caller-supplied `handle` slot with demand on `grip`, `upperGrip` and `lowerGrip`), and forwards `grip`, `upperGrip` and `lowerGrip` from `shaft` while omitting them from `root` when `params.handle` is supplied. Geometry and the compiler evaluate solids, hinges, sites and mass without local solving or stores.

- satisfied: true
