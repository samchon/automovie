# src/templates/gym/AutoMovieArchetypeBarbell.ts#AutoMovieArchetypeBarbell.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareBarbellPart.ts#declareBarbellPart`. That helper selects `mens` or `womens` defaults from `BARBELL_BANDS` via `publishedSize`, `BARBELL_RULE`, `SHAFT_KG` and `LOAD_COLORS.barbell`, builds left and right sleeve assemblies via `barSleeves` (calling the public template `AutoMovieArchetypeSleeve.part`), and passes the shaft and sleeves to the public template `AutoMovieArchetypeSleeve.bar`. Sleeve lengths and per-sleeve mass shares are emitted symbolically as `MEASURE.times(0.5, MEASURE.less(...))`. All authored sizes, `massKg`, `shaftKg`, `fitSpec`, `clearance`, `leftPlates`, `rightPlates` and `colors` pass unchanged without local fit, clearance, mass or geometry evaluation. Its helper chain imports only `@automovie/interface`, public `AutoMovieArchetypeSleeve`, public `AutoMovieArchetypePart` (inside `Sleeve` helpers) and own helpers under `src/internal/templates/gym/`. `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics` evaluate sleeve mounts, plate groups, fit findings, bearings, mass allocation and mirror symmetry.

- satisfied: true
