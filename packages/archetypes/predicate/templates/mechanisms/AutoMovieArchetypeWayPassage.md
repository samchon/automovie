# src/templates/mechanisms/AutoMovieArchetypeWayPassage.ts#AutoMovieArchetypeWayPassage.way

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWayPassage.way` delegates once to `src/internal/templates/way-passage/declareWayPassage.ts#declareWayPassage`. The helper imports only the shared `IAutoMovieEnvironmentWay` contract (`packages/interface/src/environment/declaration/IAutoMovieEnvironmentWay.ts`) and the public input type. It returns an object carrying the authored `id`, `from` and `to` place anchors, ordered `points`, and optional `support`, `width`, `height`, `direction` and `joints`; unstated optional fields are omitted rather than defaulted, and no other builder helper or runtime package is imported.

No route, slope, headroom, direction rule, joint gate or point clearance is evaluated locally and no state is stored. The environment compiler and geometry runtime own way placement, route graph construction, directional traversal, joint gating, headroom checks and all findings.

- satisfied: true
