# src/templates/garments/AutoMovieArchetypeHoodie.ts#AutoMovieArchetypeHoodie.block

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`block` delegates to `src/internal/templates/garment-compositions/AutoMovieArchetypeHoodie/garment-hoodie/declareHoodieBlock.ts#declareHoodieBlock`. It passes the attached waist option to `declareHoodie` and forwards the resulting cut, options and style to `AutoMovieArchetypeShirt.block`. The style declares the hood, drawstrings, pocket and front closure.

- satisfied: true

# src/templates/garments/AutoMovieArchetypeHoodie.ts#AutoMovieArchetypeHoodie.draft

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`draft` delegates to `src/internal/templates/garment-compositions/AutoMovieArchetypeHoodie/garment-hoodie/declareHoodieDraft.ts#declareHoodieDraft`. It passes the location and the cut and style from `declareHoodie` to `AutoMovieArchetypeShirt.draft`. The draft preserves symbolic station and zipper measurements for Geometry and Physics to evaluate during cutting and fitting.

- satisfied: true
