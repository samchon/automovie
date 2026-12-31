# src/templates/sport/AutoMovieArchetypePadelCourt.ts#AutoMovieArchetypePadelCourt.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypePadelCourt.part` delegates once to `src/internal/templates/padel-court/declarePadelCourtPart.ts#declarePadelCourtPart`. The public file imports only `@automovie/interface` and its own helper. The helper composes `AutoMovieArchetypePart`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure` and `AutoMovieArchetypeFinish` declarations: glass panels, steel posts, transparent collision panels, posture fences, pattern-string nets and three point sites are constructed from authored inputs and symbolic measure operations; the local `squareNet` helper only names an interface `pattern` rule and offsets. No geometry, mass, contact or clearance is calculated locally; the compiler and Geometry evaluate every expression, contact, mass share and solid and report findings. Authored values, opacity, shares, colors and faulty inputs pass unchanged.

- satisfied: true
