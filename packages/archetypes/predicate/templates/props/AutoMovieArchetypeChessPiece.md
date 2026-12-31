# src/templates/props/AutoMovieArchetypeChessPiece.ts#AutoMovieArchetypeChessPiece.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeChessPiece.part` delegates directly to `declareChessPiecePart` in `src/internal/templates/chess-piece/table-prop-parts/declareChessPiecePart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/chess-piece/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareChessPiecePart` selects `kind` (default `"pawn"`), `side` (default `"white"`), `crown` (`params.head ?? CHESS_PIECE_HEADS[kind]`), `build` (`CHESS_PIECE_BUILD` merged with `params.build`), and `color`. All vertical and radial dimensions (`height`, `base`, `foot`, `stem`, `collar`, `headWidth`, `headHeight`, `finialHeight`, `bodyHeight`) are authored or expressed symbolically via `MEASURE`. It declares the cylindrical `base`, turned `body` with `AutoMovieArchetypeSketch.revolve` high-detail `HOLLOW`/`COLLAR` profile, and a crown branch matching `crown.type`: `turned` (revolved/lofted head plus repeated crown `points` group and ball/cross finial), `carved` (extruded outline oriented by `side`), `tower` (cylinder with `TOWER_DRAWING` and repeated `merlons` tube-arc group), or `ball`. Only the selected crown branch is emitted. Sites `grip` (`bodyGrip`) and `rest` (circular underside) are declared on the assembly. Reference mass is kept only when no active size, build, or head field is overridden.

Geometry, repeated crown/merlon group counts and angles (`MEASURE.over`), revolve/loft meshes, mass, and contact frames are evaluated by the Model Compiler and geometry/physics engines; no local solving, tolerances, repairs, or stores run here. Repeated crown points and parapet merlons are each declared once as a group template.

- satisfied: true
