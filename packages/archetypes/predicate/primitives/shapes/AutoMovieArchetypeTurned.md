# src/primitives/shapes/AutoMovieArchetypeTurned.ts#AutoMovieArchetypeTurned.solid

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`solid` delegates once to `src/internal/primitives/turned/declareTurnedSolid.ts#declareTurnedSolid`. The public file imports only `@automovie/interface`, its own turned helpers and `IAutoMovieArchetypeSolid`; helpers import only interface types, public `AutoMovieArchetypeContact`, public `AutoMovieArchetypeMeasure`, public `AutoMovieArchetypePart`, the public turned type and own rising helper. It forwards outer stations, bores and arc to one `tube` leaf, places bottom, top and selectable mount ports from authored station heights, and builds grip sites with `Contact.of`. Geometry evaluates stations, arcs, volume, bounds and sites; the compiler binds authored values and reports station ordering. Written cases `src/primitives/shapes/turned.test.ts#turned solid arc, bore, top mount and grip`, `#turned solid reports its source station out of order and keeps a valid vessel sibling` and `#turned new solids bind symbolic sizes and follow rotated and mirrored uses` cover ordinary, faulty and transformed/symbolic behavior and are unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeTurned.ts#AutoMovieArchetypeTurned.vessel

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`vessel` delegates once to `src/internal/primitives/turned/declareTurnedVessel.ts#declareTurnedVessel`. It emits one `ring` leaf whose wall and floor profile uses symbolic `Measure.product`, `sum` and `difference` expressions over authored stations, wall thickness and floor height; it declares rest, inside, mouth and edge sites through `Contact.of`, lip sites using interface `sin`/`cos` expression nodes over authored rim angles, and grip pad sites with `exit` normal projection plus the authored `rising` station order. No radius, wall, floor, lip coordinate, volume or normal is evaluated locally; Geometry owns profile construction, volume, bounds, projection and mass, while the compiler binds expressions and reports station/floor findings. Written cases `src/primitives/shapes/turned.test.ts#turned vessel volume, floor control and ball on its floor`, `#turned vessel by rim turns its mouth down`, `#turned vessel flared inside, floor port and slanted grip`, `#turned vessel bore wall radii and edge`, `#turned vessel lips site follows rim angle`, `#turned vessel reports its source station out of order and keeps a valid solid sibling`, `#turned vessel reports a floor above the second station and keeps a valid solid sibling` and `#turned vessel reports a floor level with the first station and keeps a valid solid sibling` cover ordinary and faulty behavior and remain unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeTurned.ts#AutoMovieArchetypeTurned.ball

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`ball` delegates once to `src/internal/primitives/turned/declareTurnedBall.ts#declareTurnedBall`. It emits one `sphere` leaf with the authored radius and matter/drawing, and computes bottom, top and selectable mount port heights only as symbolic `Measure.difference` negation of the authored radius. Sphere geometry, volume, bounds and sites are Geometry's responsibility; the compiler binds expressions and reports invalid masses or radii. Written cases `src/primitives/shapes/turned.test.ts#turned vessel volume, floor control and ball on its floor`, `#turned ball mounts at bottom, middle and top` and `#turned reports two independent faults and keeps a sibling ball` cover ball mounting and faulty inputs and are unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeTurned.ts#AutoMovieArchetypeTurned.dome

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`dome` delegates once to `src/internal/primitives/turned/declareTurnedDome.ts#declareTurnedDome`. It emits one `dome` leaf forwarding radii, wall, latitude, optional arc, latitude/longitude counts and touch unchanged. Lower and upper port heights are `Measure.product` expressions over `radii.y` and interface `sin` function nodes of the authored latitude angles; no trigonometric value is evaluated, limited or repaired here. Dome surface construction, wall shell volume, bounds and projection belong to Geometry, and the compiler binds symbolic values and reports invalid geometry. Written case `src/primitives/shapes/turned.test.ts#turned dome, cone, capsule and torus declare round solids with station ports` covers a full ellipsoidal dome with lower/upper ports, and `#turned new solids bind symbolic sizes and follow rotated and mirrored uses` covers symbolic and transformed round solids; both remain unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeTurned.ts#AutoMovieArchetypeTurned.cone

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`cone` delegates once to `src/internal/primitives/turned/declareTurnedCone.ts#declareTurnedCone`. It emits one `cone` leaf with the authored radius and height, and exposes `bottom`, `top` and selectable `base` ports using only symbolic `Measure.product` half-height and negation expressions and fixed flip frames. Cone solid, volume, bounds and site geometry are evaluated by Geometry; the compiler owns binding, shape faults and mass findings. Written cases `src/primitives/shapes/turned.test.ts#turned dome, cone, capsule and torus declare round solids with station ports` and `#turned new solids bind symbolic sizes and follow rotated and mirrored uses` exercise ordinary base/apex mounts and symbolic cone volume and are unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeTurned.ts#AutoMovieArchetypeTurned.capsule

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`capsule` delegates once to `src/internal/primitives/turned/declareTurnedCapsule.ts#declareTurnedCapsule`. It emits one `capsule` leaf forwarding radius, cylindrical height and optional deviation, and places bottom, top and selectable mount ports with symbolic `Measure.product`, `sum` and negation expressions. No cap geometry, volume, tolerance or correction is local; Geometry evaluates capsule forms, bounds, mass and sites and the compiler reports binding or range findings. Written cases `src/primitives/shapes/turned.test.ts#turned dome, cone, capsule and torus declare round solids with station ports` and `#turned new solids bind symbolic sizes and follow rotated and mirrored uses` cover capsule poles, middle mount, symbolic volume and rotation, and are unexecuted here.

- satisfied: true

# src/primitives/shapes/AutoMovieArchetypeTurned.ts#AutoMovieArchetypeTurned.torus

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`torus` delegates once to `src/internal/primitives/turned/declareTurnedTorus.ts#declareTurnedTorus`. It emits one `torus` leaf forwarding radius, tube, sides, segments, arc, radii placement, round and optional winding turns/length/after list unchanged, with a single `base` frame at the ring middle. Torus segments, winding distribution, volume, bounds and frames are evaluated by Geometry and bound by the compiler; the builder performs no tessellation, winding count arithmetic, mass or repair. Written cases `src/primitives/shapes/turned.test.ts#turned dome, cone, capsule and torus declare round solids with station ports` and `#turned new solids bind symbolic sizes and follow rotated and mirrored uses` cover the ordinary torus declaration and shared transformed round-solid declarations; they have not been executed here.

- satisfied: true
