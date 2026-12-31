# src/templates/props/AutoMovieArchetypeInhaler.ts#AutoMovieArchetypeInhaler.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeInhaler.part` delegates directly to `declareInhalerPart` in `src/internal/templates/inhaler/inhaler/declareInhalerPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/inhaler/`, composing `@automovie/interface`, public `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` (via `aidContact`), and `AutoMovieArchetypeSketch`.

`declareInhalerPart` resolves `reference` and `params` via `ownSizes` (dropping `reference.mass` when sizes or `build` change) and merges `INHALER_BUILD` and `INHALER_COLORS`. Using symbolic `MEASURE` expressions, it emits `foot`, bored `sleeve`, bored `mouthpiece`, and sliding aluminium `canister` dressed via `dressPieces`/`INHALER_DRESS`. Slide joint `canister` spans `[0, travel]` downward along `-Y`, with sites `canister`, `mouthpiece`, `rest`, and `grip` (`roundGrip`). It wraps the base frame with `inhaler` draw (`units`, `authoredLimits`, `inhalerFits(build)`).

The Model Compiler and geometry/physics engines evaluate bored cylinder solids, slide travel, mass allocation, site frames, and fit findings; no local solving, tolerances, hidden repairs, or stores run here.

- satisfied: true
