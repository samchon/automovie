# src/templates/gym/AutoMovieArchetypeParallelBars.ts#AutoMovieArchetypeParallelBars.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/gym/gym-parts/declareParallelBarsPart.ts#declareParallelBarsPart`. That helper selects `dipStation` or `parallelBars` defaults from `PARALLEL_BARS_FORMS`, `PARALLEL_BARS_BANDS` (via `publishedSize`) and `STOCK`, builds each rail through `saggingSpan` (producing a `roundRod` or `oval` shape, `leftGrip`/`rightGrip` span sites, optional bend controls and plain drawing for oval rails), adds left/right girders, uprights and either outward `foot` boxes or end `crossbar` boxes with `dressOf(SUSPENDED_DRESSES.parallelBars, ...)`, and emits the assembly via `declareStandingBodies` with `declareMirrorSymmetry` (pairing grips and, when `sag !== undefined`, `barLeftSag`/`barRightSag`), `totalKg: massKg`, `acoustic: rail` (defaulting to the kind's `form.acoustic`) and optional `bends`. No sag solving, profile meshing or mass calculation runs locally; `@automovie/compiler` and `@automovie/geometry` evaluate spans, bends, oval extrusions, sites and allocated mass.

- satisfied: true
