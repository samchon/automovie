# src/templates/sport/equipment/AutoMovieArchetypeKendoKote.ts#AutoMovieArchetypeKendoKote.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareKendoKotePart.ts#declareKendoKotePart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It composes the tubular forearm cuff (`kendoKoteCuff` finish, `kote` site) and an articulated mitten sub-assembly (split `palm` extrusion with `thumbGap` opening, hollow `mitten` extrusion, closed `tip`, tubular `thumb` and `thumbTip` with `bar` finish, and inside `wear` site) joined by the `wrist` hinge (`[0, wristBend]`). Handedness (`left`/`right`), dimensions, colours, mass and optional `pressed` fabric rig material pass unchanged as symbolic expressions with no local numerical evaluation, tolerances, random draws, fallbacks or stores. The compiler and geometry/physics owners evaluate tubes, extrusions, finishes, handed placement, mass allocation, wrist travel and pressed material response.

- satisfied: true
