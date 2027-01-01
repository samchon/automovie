# src/templates/garments/AutoMovieArchetypeCoat.ts#AutoMovieArchetypeCoat.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`block` delegates to `src/internal/templates/garment-compositions/AutoMovieArchetypeCoat/garment-coat/declareCoatBlock.ts#declareCoatBlock`. It passes the attached waist option to `declareCoat` and forwards the resulting cut, options and style to `AutoMovieArchetypeShirt.block`. The style declares the collar, pockets, belt and front closure.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeCoat.ts#AutoMovieArchetypeCoat.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` delegates to `src/internal/templates/garment-compositions/AutoMovieArchetypeCoat/garment-coat/declareCoatDraft.ts#declareCoatDraft`. It passes the location and the cut and style from `declareCoat` to `AutoMovieArchetypeShirt.draft`. The draft preserves symbolic station and zipper measurements for Geometry and Physics to evaluate during cutting and fitting.

- satisfied: true
