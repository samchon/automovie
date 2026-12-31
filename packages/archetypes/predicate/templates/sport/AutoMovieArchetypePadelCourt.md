# src/templates/sport/AutoMovieArchetypePadelCourt.ts#AutoMovieArchetypePadelCourt.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/padel-court/declarePadelCourtPart.ts#declarePadelCourtPart`. The public file imports only `@automovie/interface` and its own helper. The helper composes `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeFinish` declarations: glass panels, steel posts, transparent collision panels, posture fences, pattern-string nets and three point sites are constructed from authored inputs and symbolic measure operations; the local `squareNet` helper only names an interface `pattern` rule and offsets. No geometry, mass, contact or clearance is calculated locally; the compiler and Geometry evaluate every expression, contact, mass share and solid and report findings. Authored values, opacity, shares, colors and faulty inputs pass unchanged. Written cases `src/templates/sport/AutoMovieArchetypePadelCourt.test.ts#declares a padel court with its net, walls and entry fences`, `#sizes glass, fences, net and density colors from stated values` and `#keeps physical dimensions, sites and ports in high detail while changing drawings` cover declaration, stated sizes/colors and detail; they remain unexecuted here.

- satisfied: true
