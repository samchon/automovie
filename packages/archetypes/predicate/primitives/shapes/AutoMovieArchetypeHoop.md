# src/primitives/shapes/AutoMovieArchetypeHoop.ts#AutoMovieArchetypeHoop.whole

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`whole` delegates once to `src/internal/primitives/hoop/declareHoopWhole.ts#declareHoopWhole`. The public file imports only `@automovie/interface`, its own hoop helpers and `IAutoMovieArchetypeSolid`; the helper imports interface types, public `AutoMovieArchetypeContact`, public `AutoMovieArchetypeMeasure`, public `AutoMovieArchetypePart` and the public hoop namespace type. It maps radius, tube, sides and grip choices into one closed `path` with an elliptic arc point, a `rim` site via `Contact.of`, an optional `base` look frame and grip sites that use `arc` projections. Only symbolic `Measure.sum` for a full turn from the authored first corner and `Measure.product` for rim thickness are created; no arc sampling, angle normalization, tessellation or fit calculation occurs. Geometry owns arc expansion, path geometry, sites and mass; the compiler binds expressions and reports findings. Written cases `src/primitives/shapes/hoop.test.ts#hoop whole spans its radii, has a thick rim and a grip following the ring`, `#hoop whole sides creates sixteen straight runs with a corner at +X`, `#hoop binds symbolic sizes and follows a rotated parent and mirror`, `#hoop reports independent shape and mass faults and keeps its sound sibling` and `#hoop composes a wall towel ring on a straight standoff` cover ordinary, sided, symbolic/transformed, faulty and composed inputs and remain unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeHoop.ts#AutoMovieArchetypeHoop.arc

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`arc` delegates once to `src/internal/primitives/hoop/declareHoopArc.ts#declareHoopArc`. It emits one open `path` with an authored elliptic arc and forwards from/to angles unchanged into `start` and `end` ports via `arc` projections, plus the shared `base` look frame. No trigonometric coordinate, sweep normalization, tessellation or angle evaluation is local; Geometry evaluates the arc and sites and the compiler reports invalid inputs. Written case `src/primitives/shapes/hoop.test.ts#hoop arc places its ends on the arc about its base` covers quarter, half and clockwise arcs, and `#hoop binds symbolic sizes and follows a rotated parent and mirror` covers symbolic and transformed declarations; both are unexecuted here.

- satisfied: true
