# src/templates/gym/AutoMovieArchetypePullUpBar.ts#AutoMovieArchetypePullUpBar.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declarePullUpBarPart.ts#declarePullUpBarPart`. That helper resolves `gym` or `horizontalBar` defaults from `PULL_UP_BAR_BANDS` (via `publishedSize`) and `STOCK`, derives symbolic `height`, `axis` and `head` expressions via `MEASURE`, builds the `bar` via `saggingSpan` (with `bar` span site and optional bend), adds left/right `Upright` rods, `Plate` boxes and, when `kind === "horizontalBar"` or any guy dimension is supplied, four taut `strutBetween` guy cables anchored with `publishedSize(PULL_UP_BAR_BANDS.horizontalBar[field])` defaults, and emits the result via `declareStandingBodies` with `dressOf(TRAINING_DRESSES.pullUpBar, ...)`, `totalKg: massKg` and optional `bends`. No guy geometry solving, sag calculation or mass distribution runs locally; `@automovie/compiler` and `@automovie/geometry` evaluate the bar span, bends, struts, sites and allocated mass.

- satisfied: true
