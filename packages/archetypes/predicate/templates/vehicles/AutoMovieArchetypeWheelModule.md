# src/templates/vehicles/AutoMovieArchetypeWheelModule.ts#AutoMovieArchetypeWheelModule.hub

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelModule.hub` delegates once to `src/internal/templates/transport/part-templates/declareWheelHubPart.ts#declareWheelHubPart`. The public file and its helpers under `src/internal/templates/transport/` import only `@automovie/interface`, public primitives (`AutoMovieArchetypePart`), public templates (`AutoMovieArchetypeRotor`), and transport-local helpers without cycles or cross-builder private imports. It builds the `carrier` leaf (with `foot`, `bearing`, and `liftMount` site), rotating `flange` and `pilot` leaves, optional `mount` port radial `fit`, and optional `flangeDrawing` using symbolic `scaled` expressions and density weights. Geometry, placement, fit, mass, and rotation findings are evaluated by the compiler and geometry/physics engines.

- satisfied: true

# src/templates/vehicles/AutoMovieArchetypeWheelModule.ts#AutoMovieArchetypeWheelModule.tyre

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelModule.tyre` delegates once to `src/internal/templates/transport/part-templates/declareTyrePart.ts#declareTyrePart`. It composes one `AutoMovieArchetypePart.leaf` tube solid with `seat`, `tread`, and `mark` ports, optional `seat` port radial `fit`, `grip` round site, `weight` rule (default `{ type: "measured", kg: 2 }`), and `drawing` (default `contouredRing(0.4)`), using only symbolic `scaled` expressions and transport-local helpers. Authored inputs pass unchanged; geometry, placement, fit, mass, and clearance belong to the compiler and geometry/physics engines.

- satisfied: true

# src/templates/vehicles/AutoMovieArchetypeWheelModule.ts#AutoMovieArchetypeWheelModule.spokedRing

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelModule.spokedRing` delegates once to `src/internal/templates/transport/part-templates/declareSpokedRingPart.ts#declareSpokedRingPart`. It builds the `hubBoss` and `rim` tube leaves via `AutoMovieArchetypePart.leaf` and wires repeated radial spokes using symbolic `difference`, `quotient`, `scaled`, `sum`, and `turnedFrame` helpers without synthesizing a rolling band. Density, material, spoke count, and optional `rimDrawing` pass unchanged; geometry, placement, mass, and clearance evaluation belong to the compiler and geometry/physics engines.

- satisfied: true

# src/templates/vehicles/AutoMovieArchetypeWheelModule.ts#AutoMovieArchetypeWheelModule.helm

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelModule.helm` delegates once to `src/internal/templates/transport/part-templates/declareHelmPart.ts#declareHelmPart`. It mounts a supplied `wheel` slot (wrapped via `asPartUse`) or defaults to public `AutoMovieArchetypeWheelModule.spokedRing()` onto a `column` tube leaf via `AutoMovieArchetypePart.hinge` with authored `range` (default `[-540, 540]`), exposing `base`, `mark`, `grip`, and `steer` without adding a rolling band. Geometry, placement, mass, travel, and clearance are evaluated by the compiler and geometry/physics engines.

- satisfied: true

# src/templates/vehicles/AutoMovieArchetypeWheelModule.ts#AutoMovieArchetypeWheelModule.compose

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelModule.compose` delegates once to `src/internal/templates/transport/part-templates/declareWheelModulePart.ts#declareWheelModulePart`. It permanently mounts a supplied or default `AutoMovieArchetypeWheelModule.hub()` and `tyre()` via `AutoMovieArchetypePart.fixed`, applies `detail` only when `wheelDetail` is stated, omits `bands` when `band === null`, and otherwise declares the coaxial `road` band referencing `wheel/tread`, `hub/spin`, and `wheel/mark` with authored `coaxialGap`, `coaxialAngle`, and `material`. Slots, detail, and band specs pass unchanged; geometry, fit, mass, coaxiality, and rolling clearance belong to the compiler and geometry/physics engines.

- satisfied: true

# src/templates/vehicles/AutoMovieArchetypeWheelModule.ts#AutoMovieArchetypeWheelModule.caster

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelModule.caster` delegates once to `src/internal/templates/transport/part-templates/declareCasterPart.ts#declareCasterPart`. It mounts a supplied or default `AutoMovieArchetypeWheelModule.tyre()` beneath `mountPlate` and a `fork` frame using symbolic `scaled` and `difference` offsets, exposes `swivel` and `roll` controls, and emits the `brake` channel only when `braked` is true without removing either axis. Geometry, placement, mass, contact bands, braking, and clearance are evaluated by the compiler and geometry/physics engines.

- satisfied: true

# src/templates/vehicles/AutoMovieArchetypeWheelModule.ts#AutoMovieArchetypeWheelModule.pairedAxle

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieArchetypeWheelModule.pairedAxle` delegates once to `src/internal/templates/transport/part-templates/runnerAxle.ts#runnerAxle`, composing the public `AutoMovieArchetypeRunner` template with `carrier` beam, `leftKnuckle`/`rightKnuckle` frames, and supplied or default `AutoMovieArchetypeWheelModule.compose()` wheel slots. It omits steering hinges when `steerRange` is absent and omits `road` band forwarding when `rolling` is false. Track, dimensions, slots, and ranges pass unchanged; geometry, fit, mass, steering, rolling contact, and clearance belong to the compiler and geometry/physics engines.

- satisfied: true
