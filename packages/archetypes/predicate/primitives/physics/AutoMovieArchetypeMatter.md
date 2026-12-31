# src/primitives/physics/AutoMovieArchetypeMatter.ts#AutoMovieArchetypeMatter.weighed

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`weighed` delegates to `src/internal/primitives/matter/declareMatterWeighed.ts#declareMatterWeighed` using the own `matter/MATTERS.ts` table row for `kind`. It copies the row's contact material, estimated colour, roughness and optional opacity and emits `weight: { type: "density", kgPerM3: row.density.kgPerM3 }`; row density sources remain attached in the table data, and no density, volume or mass is evaluated here. The public file imports only `@automovie/interface`, the moved solid type and its own `internal/primitives/matter/` files. `packages/geometry` and the compiler compute mass from the emitted density rule and report invalid values. `src/primitives/physics/matter.test.ts#matter weighed cubes keep density, contact material and look` checks the compiled mass and look.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeMatter.ts#AutoMovieArchetypeMatter.shared

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`shared` delegates to `src/internal/primitives/matter/declareMatterShared.ts#declareMatterShared`. It maps the same matter table row to the material and estimated look fields and emits `weight: { type: "allocated", density: row.density.kgPerM3 }`. The relative-density share or volume division is not performed here; `packages/geometry` and the compiler allocate the assembly total from the authored rule. `src/primitives/physics/matter.test.ts#matter shared cubes divide a stated mass by relative density` and `src/primitives/physics/matter.test.ts#matter shared matter fits a multi-leaf solid` cover the compiled and multi-leaf declarations.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeMatter.ts#AutoMovieArchetypeMatter.measured

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`measured` delegates to `src/internal/primitives/matter/declareMatterMeasured.ts#declareMatterMeasured`, which removes only the authoring `kg` field from the appearance fields and wraps it unchanged in `weight: { type: "measured", kg }`. The numeric mass may be a symbolic `IExpression` and is neither evaluated nor checked locally. `packages/geometry` binds the expression from the active draw and reports negative or unresolvable mass at its authored path. `src/primitives/physics/matter.test.ts#matter measured and drawn keep their mass rule and state invalid mass unchanged` checks literal, symbolic and negative `kg` values.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeMatter.ts#AutoMovieArchetypeMatter.drawn

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`drawn` delegates to `src/internal/primitives/matter/declareMatterDrawn.ts#declareMatterDrawn`, spreading the authored optional appearance fields unchanged and adding `weight: { type: "drawing" }`. It creates no solid, mass, material or look values; the compiler and geometry treat the drawing weight as visual-only. `src/primitives/physics/matter.test.ts#matter measured and drawn keep their mass rule and state invalid mass unchanged` checks the emitted declaration with and without appearance fields.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeMatter.ts#AutoMovieArchetypeMatter.substance

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`substance` delegates to `src/internal/primitives/matter/declareMatterSubstance.ts#declareMatterSubstance`, which returns the authored interface substance record unchanged. Its id, measured density with source, friction pairs with sources, acoustic class, scraping and appearance fields are not filled or inferred; `packages/geometry` validates them in `checkModelSubstance.ts` and the compiler reports findings. `src/primitives/physics/matter.test.ts#matter custom substance, layer, flight, bound and friction preserve measured data and sources` checks the preserved record and its compiled use.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeMatter.ts#AutoMovieArchetypeMatter.surfaceLayer

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`surfaceLayer` delegates to `src/internal/primitives/matter/declareMatterSurfaceLayer.ts#declareMatterSurfaceLayer`, returning the authored bindable `IAutoMoviePartLayer` unchanged. The primitive adds no order, thickness, colour, material or face zone and performs no layer sorting or thickness arithmetic; `packages/geometry` builds coat look and cover geometry, clearance and annular mass from the declaration. `src/primitives/physics/matter.test.ts#matter custom substance, layer, flight, bound and friction preserve measured data and sources` checks symbolic cover thickness and coat fields.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeMatter.ts#AutoMovieArchetypeMatter.flight

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`flight` delegates to `src/internal/primitives/matter/declareMatterFlight.ts#declareMatterFlight`, returning the authored drag, restitution and outcome declaration unchanged. It evaluates no coefficient, area, rebound or threshold; `packages/geometry` and the compiler bind and report its fields, and `@automovie/physics` consumes the flight response. `src/primitives/physics/matter.test.ts#matter custom substance, layer, flight, bound and friction preserve measured data and sources` checks the emitted flight declaration.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeMatter.ts#AutoMovieArchetypeMatter.fracture

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`fracture` delegates to `src/internal/primitives/matter/declareMatterFracture.ts#declareMatterFracture`, which returns `{ outcome: { fracture: energy } }` with the authored joules expression unchanged. It performs no threshold comparison, fragmentation or averaging; the compiler and geometry bind the threshold and report invalid values, and `@automovie/physics` applies the impact response. `src/primitives/physics/matter.test.ts#matter custom substance, layer, flight, bound and friction preserve measured data and sources` checks symbolic fracture energy preservation.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeMatter.ts#AutoMovieArchetypeMatter.massBound

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`massBound` delegates to `src/internal/primitives/matter/declareMatterMassBound.ts#declareMatterMassBound`, emitting `{ type: "bound-mass", minimum, source }` from the authored fields unchanged. The primitive does not check the positive minimum, trim the source or modify mass; `packages/geometry/src/internal/part-laws/boundPartMass.ts` validates the bound, scales mass and inertia, and the compiler reports findings. `src/primitives/physics/matter.test.ts#matter custom substance, layer, flight, bound and friction preserve measured data and sources` checks the symbolic bound and its corrected compiled mass.

- satisfied: true

# src/primitives/physics/AutoMovieArchetypeMatter.ts#AutoMovieArchetypeMatter.frictionPair

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

`frictionPair` delegates to `src/internal/primitives/matter/declareMatterFrictionPair.ts#declareMatterFrictionPair`, which emits the authored `against`, symbolic `static` and `kinetic` coefficients and required `source` unchanged. It supplies no default coefficient, material or source and checks no ordering; `packages/geometry/src/internal/part-laws/partFrictions.ts` binds and validates the pair and the compiler reports findings. `src/primitives/physics/matter.test.ts#matter custom substance, layer, flight, bound and friction preserve measured data and sources` checks the symbolic pair and compiled frictions product, while `src/primitives/physics/matter.test.ts#matter focus: invalid friction coefficients keep their source and role on the declaration` checks invalid coefficients are preserved for the compiler finding.

- satisfied: true
