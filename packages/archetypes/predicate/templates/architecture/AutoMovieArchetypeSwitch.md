# src/templates/architecture/AutoMovieArchetypeSwitch.ts#AutoMovieArchetypeSwitch.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeSwitch.part` delegates once to `src/internal/templates/switch/declareSwitchPart.ts#declareSwitchPart`. The public module and its helper import only `@automovie/interface`, public primitives (`AutoMovieArchetypeDraw`, `AutoMovieArchetypeLocalFrame`, `AutoMovieArchetypeMeasure`, `AutoMovieArchetypePart`, `AutoMovieArchetypeContact`, `AutoMovieArchetypeFinish`) and `AutoMovieArchetypeSwitch` itself, without cycles or other builders' internals.

The helper names the wall plate extrusion with its kind-specific opening (circular ellipse hole for `button`, rectangular hole for `rocker`), the moving face leaf (turned `+Z` tube for `button`, box for `rocker`), fixed mounts, the `press` slide or hinge joint with `press` control, `press` round site for `button` or `upper`/`lower` pad sites for `rocker`, and rocker `stops` referencing `press` and `body` ports. All dimensions and frame offsets are symbolic `AutoMovieArchetypeMeasure` expressions. `draw` passes authored values unchanged with `units`, ADA reach `bands`, `limits` and the button `faceDepth - travel >= 0` constraint, omitting inactive kind-specific geometry, sites, stops and constraints. The compiler and Geometry evaluate expressions, joints, stops, constraints, contacts, mass allocation and findings. No domain calculation, local repair, random draw or store exists. Static tables live in `src/internal/templates/switch/SWITCH_CONSTANTS.ts` (single exported object, imported with `import type` for the public namespace so no runtime import cycle exists).

- satisfied: true
