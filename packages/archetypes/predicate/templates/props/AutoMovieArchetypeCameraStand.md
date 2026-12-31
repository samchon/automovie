# src/templates/props/AutoMovieArchetypeCameraStand.ts#AutoMovieArchetypeCameraStand.part

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeCameraStand.part` delegates directly to `declareCameraStandPart` in `src/internal/templates/camera-stand/stand-forms/declareCameraStandPart.ts` with `params` and `REFERENCE`. All private helpers live exclusively under `src/internal/templates/camera-stand/`, composing `@automovie/interface` and public `AutoMovieArchetypePart` and `AutoMovieArchetypeSketch`.

`declareCameraStandPart` selects the `ringLightStand` or `tripod` reference via `ownSizes` (dropping `reference.mass` when relevant sizes or build fields change), merges `CAMERA_STAND_BUILD` and `CAMERA_STAND_COLORS`, and builds three identical legs through `tripodLegs` using one leg sub-assembly instanced at 0, 120, and 240 degrees with draw laws (`fall`, `spread`, `length` distance, optional `fold` inclination) and controls `legFold0..2` / `legSection0..2` plus `foot0..2` sites. It adds hub, bored sleeve, column, head sphere, power knob, sprung phone clamp (`sprungClampPieces`), and conditionally `ring` (torus with `RING_LIGHT` drawing) plus `clampPost` for `ringLightStand`. Joints declare `height` (slide), `pan` (hinge), `tilt` (hinge), `clampOpening` (slide), and `switchSlide` (slide, exposed as control `powerSwitch`). `withDraw` wraps the assembly with `cameraStand` draw, `CAMERA_STAND_UNITS`, `authoredLimits`, `cameraStandConstraints(build)`, and all active parameter bindings.

The Model Compiler and geometry/physics engines evaluate tripod leg lengths/inclinations, solid meshes, joint ranges, mass allocation, and constraint findings; no local solving, tolerances, hidden repairs, or stores run in this template. Ring-light pieces are omitted when `kind` is not `ringLightStand`, and the three legs reuse one declaration.

- satisfied: true
