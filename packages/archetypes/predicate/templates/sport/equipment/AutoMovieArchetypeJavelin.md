# src/templates/sport/equipment/AutoMovieArchetypeJavelin.ts#AutoMovieArchetypeJavelin.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates directly to `src/internal/templates/sport-equipment/declareJavelinPart.ts#declareJavelinPart`. The helper imports only `@automovie/interface`, public primitives (`AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeTurned`), and its own internal helpers (`SPORT_DRAWINGS.ts#SPORT_DRAWINGS`, `SPORT_FRAMES.ts#SPORT_FRAMES`). It declares a `draw` block with front/rear grip-thickness limits and head/shaft/tail taper constraints, a `balanceAxis` port and `balance` declaration against `["head", "shaft"]`, the gauged three-section tapered body (`head` steel share `0.2`, `shaft` share `0.37`, `tail` share `0.43`), the drawn-only `cord` grip sleeve (`javelinCord` wound finish), and `grip` and `tip` sites. Authored kind defaults, taper fractions, lengths, diameters, balance point, colours, material and mass pass unchanged as symbolic expressions with no local evaluation, tolerances, random draws, fallback repairs or stores. The compiler and geometry/physics owners evaluate draw rules, balance solving, turned sections, finish, mass allocation, placement and contact sites.

- satisfied: true
