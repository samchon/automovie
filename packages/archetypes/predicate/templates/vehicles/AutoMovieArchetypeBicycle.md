# src/templates/vehicles/AutoMovieArchetypeBicycle.ts#AutoMovieArchetypeBicycle.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeBicycle.part` delegates once (no parameter initializer) to `src/internal/templates/bicycle/declareBicyclePart.ts#declareBicyclePart`, composing only `@automovie/interface` types and public primitives `AutoMovieArchetypePart`, `AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeCoupling`, `AutoMovieArchetypeMatter` and `AutoMovieArchetypeBandRoll`. Zero imports from `models/`, `internal/part-templates/` or other builders.

It restores steering (`steering` hinge, `stem`, `handlebar`, `steerer`, `forkCrown`, `leftFork`, `rightFork`, `frontAxle`, `leftGrip`, `rightGrip`), `crank` endless hinge with `spindle`/`leftCrank`/`rightCrank`, counter-rotating level `leftSpindle`/`rightSpindle` followers with `pedal-left`/`pedal-right` and `leftPedal`/`rightPedal` sites, spoked wheels (`wheel-front`/`wheel-rear`, `wheel-front-rim`/`wheel-rear-rim`, `wheel-front-hub`/`wheel-rear-hub`, circle-course spokes, rolling bands, mark ports), high-detail `drawing` defaults, `mirrorSides` symmetry, `bicycleAxles` trig laws (`columnLength`, `columnRun`, `rearRun`) via `uses.drawn`, all 36 `Dimension` entries, `BUILD`, `COLORS`, `UNITS`, `REFERENCE` and `totalKg`. Note: animated chain links (`bicycleChain`) and gear freewheel selector are not yet ported from legacy `declareBicyclePart.ts`; all other geometry, mass, band, coupling and findings evaluation belongs to the compiler and engines.

Unresolved path: the animated chain links and gear/freewheel selector remain unported from the retired legacy builder (`src/internal/templates/bicycle/declareBicyclePart.ts:65-68` only reads `gears`); owner: Archetypes templates; repair: replace with symbolic declarations or public primitives and re-review.

- satisfied: false
