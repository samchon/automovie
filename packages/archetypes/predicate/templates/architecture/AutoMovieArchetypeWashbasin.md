# src/templates/architecture/AutoMovieArchetypeWashbasin.ts#AutoMovieArchetypeWashbasin.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWashbasin.part` delegates once to `src/internal/templates/washbasin/declareWashbasinPart.ts#declareWashbasinPart`. That helper imports only `@automovie/interface`, the public primitives `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact` and `AutoMovieArchetypeMatter`, and the public type `AutoMovieArchetypeWashbasin.IPartParams`; it calls no legacy model and no other builder's private helper (including bypassing the provisional `AutoMovieArchetypeMixer` stub). Authored basin and mixer dimensions, `mass` and `drawings` pass unchanged through symbolic `AutoMovieArchetypeMeasure` expressions into the four basin rim blocks and floor block, the `edge` and `bowl` sites, and the nested `mixer` assembly (`tap` hinge `[-leverTurn, leverTurn]` on an empty frame carrying `lift` hinge `[0, leverLift]`, fixed `mouth` site and moving `leverGrip` site). The `pouring` channel and `water` stream output are omitted when `stream` is absent. Geometry, kinematics, mass allocation, stream output and findings remain owned by `@automovie/compiler`, `@automovie/geometry` and `@automovie/physics`.

- satisfied: true
