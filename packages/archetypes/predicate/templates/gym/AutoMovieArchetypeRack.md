# src/templates/gym/AutoMovieArchetypeRack.ts#AutoMovieArchetypeRack.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareRackPart.ts#declareRackPart`. That helper fills defaults from `RACK_REFERENCE`, `RACK_PIN_COUNT` and `LOAD_COLORS.rack`, passes `pin` directly or as the symbolic `{ function: "floor", of: MEASURE.times(0.5, MEASURE.less(pins, 1)) }` expression, leaves `pins` unchanged for compiler group count checking (`least: 1`), and emits `frame` via `declareStandingBodies` with extruded uprights, front/rear feet, rear tie, optional `safety` arms and `safety` site, and `dressOf(LOAD_DRESSES.rack, ...)`. It attaches a `pin` group applying `childHoles` to both uprights and nesting a `travel` group (`extra: -1`) that keeps the hooks (`layBody`) fixed for one pin or attaches a `pin` slide joint over `[lowest - rest, highest - rest]` when more than one pin exists. No hole placement evaluation, count rounding or slide validation runs locally; `@automovie/compiler` and `@automovie/geometry` evaluate groups, cut holes, slide limits, sites and allocated mass.

- satisfied: true
