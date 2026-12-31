# src/templates/props/AutoMovieArchetypeHoseLine.ts#AutoMovieArchetypeHoseLine.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeHoseLine.part` delegates directly to `declareHoseLinePart` in `src/internal/templates/hose-line/hand-prop-parts/declareHoseLinePart.ts`. All private helpers live exclusively under `src/internal/templates/hose-line/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareHoseLinePart` resolves `HOSE_LINE_SIZE` against `params` via `ownSizes` and merges `HOSE_LINE_COLORS`. When `params.matter` is absent, the hose run is rigid (`rodPiece` + `knuckle` sphere) mounted on two orthogonal bend hinges (`flex` and `flexPitch`). When `params.matter` is supplied, the hose run is a hollow `spanning` strut with `{ type: "cord", matter: params.matter }` yield and `flex`/`flexPitch` are omitted. Both branches include the bored coupling `lead`, tapered `nozzle` (`turnedPiece` with `hoseNozzleForm`), `bailAxle`, left/right `bailArm`, and `bailBar` hinged by `bail`, dressed via `dressPieces`/`HOSE_LINE_DRESS`. Sites expose `nozzle`, `run`, `backup`, `bailTip`, `coupling`, and `tip`, plus port `tail`.

The Model Compiler and geometry/physics engines evaluate tube/strut/turned solids, cord yield, joint motion, mass allocation, and site/port frames; no local calculation, tolerance, hidden repair, or store occurs.

- satisfied: true
