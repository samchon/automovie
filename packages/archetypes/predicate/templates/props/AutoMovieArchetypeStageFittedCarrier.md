# src/templates/props/AutoMovieArchetypeStageFittedCarrier.ts#AutoMovieArchetypeStageFittedCarrier.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`part` delegates once to `src/internal/templates/stageFittedCarrier/declareStageFittedCarrierPart.ts#declareStageFittedCarrierPart`, passing `params`, `REFERENCE` and `COLORS`. The helper imports only `@automovie/interface` and public primitives (`AutoMovieArchetypeBlock`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeFinish`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMatter`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`). It composes `base`, `left-wall`, `right-wall`, `front-wall` and `rear-wall` box leaves with distinct `base`, `sides` and `ends` colors, eased finish drawing, `ground: { stands: true }`, `mass`/`kg` handling (shared allocation on reference or explicit mass, weighed foam otherwise), sites `belt`, `mouth`, `opening` and `seated`, and symbolic `draw` laws, limits and constraints. All dimensions pass unchanged as symbolic `AutoMovieArchetypeMeasure` expressions; Geometry, Physics and the compiler evaluate solids, bounds, mass, clearance and findings without legacy helpers, casts or stores.

- satisfied: true
