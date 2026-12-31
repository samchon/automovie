# src/templates/AutoMovieArchetypeWayPassage.ts#AutoMovieArchetypeWayPassage.way

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWayPassage.way` delegates once to `src/internal/templates/way-passage/declareWayPassage.ts#declareWayPassage`. The helper imports only the shared `IAutoMovieEnvironmentWay` interface type and the public input type. It declares the authored `id`, `from` and `to` place anchors, ordered `points`, optional `support`, `width`, `height`, `direction` and gating `joints`; unstated optional fields are omitted rather than defaulted. It evaluates no route, slope, headroom, direction rule, joint gate or point clearance and stores no result.

The environment compiler and geometry runtime own way placement, route graph construction, directional traversal, joint gating, headroom and all findings. `src/templates/wayPassage.test.ts` checks the complete declaration and omission of unstated optional fields for both ordinary anchor names and local point values; the tests are written but not executed here.
