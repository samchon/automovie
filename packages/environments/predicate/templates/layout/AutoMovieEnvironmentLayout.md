# src/templates/layout/AutoMovieEnvironmentLayout.ts#AutoMovieEnvironmentLayout.create

## @evidence .agents/skills/contracts/clauses.md#api-composition

`create` calls only `src/internal/templates/declareEnvironment.ts`, which spreads the declaration and sets `type: "environment"`. Entry order and anchor paths are untouched, forward references and cycles are kept for the compiler, and nothing is defaulted. `src/executable/cases/layoutCreate.test.ts#places an entry on the anchor of one declared after it, and keeps the source order`, `src/executable/cases/layoutCreate.test.ts#reports an anchor no entry has, naming the anchors there are` and `src/executable/cases/layoutCreate.test.ts#reports entries that stand on each other, naming the circle once` check those three behaviours. The catalog case varies location, seed, choices, axes, north bearing, frame, space, control limits, sights, links, light sets, openings and couplings through it.

The three reference cases and the catalog case passed at commit 720fe02abb2 in CI run 52530462064, job 162522273720, where all 25 Environments test files passed. Later uncommitted edits were not part of that run.

- satisfied: true

# src/templates/layout/AutoMovieEnvironmentLayout.ts#AutoMovieEnvironmentLayout.building

## @evidence .agents/skills/contracts/clauses.md#api-composition

`building` calls `src/internal/templates/declareEnvironmentBuilding.ts`. It maps rooms and openings to fields, defaults `sill` to 0, `floor` to `BUILDING_FLOOR` and `stairs` to none, takes the wall finish from the public `Feature.finish`, and states a `void` fill for a bare opening. The catalog case varies `finish`, `floor` and `stairs`.

Defect 1: for a filled opening with an `outline`, `src/internal/templates/demandOpeningFill.ts` computes the outline's extents as `Math.max` minus `Math.min` on each axis and states them as `maxSize`. That is a bound derived in the package. Owner: Environments with the compiler owner. Repair: pass the outline and let the compiler derive the bound of the filling from it.

Defect 2: the same demand goes through `Feature.demand`, so a caller bound is merged by `Math.min` locally, and a filling that is not a part use loses the `mount` port, passage site, controls and size demands without a finding. Owner: Environments. Repair: apply the two repairs stated for `Feature.demand`.

A footprint whose `type` is neither `edges` nor `rectangle` is emitted as `polygon`, so a wrong runtime value is relabelled and not passed on for diagnosis. Repair: switch over the three types and pass any other value through.

- satisfied: false

# src/templates/layout/AutoMovieEnvironmentLayout.ts#AutoMovieEnvironmentLayout.lift

## @evidence .agents/skills/contracts/clauses.md#api-composition

`lift` calls `src/internal/templates/declareEnvironmentLift.ts`, which declares the way, one cab, a casing, one stop per entry, fittings and door couplings. Car and plate demands go through the public `Feature.demand`, `unlocking` defaults to 0.35 m with its standard cited, and finishes default to `LIFT_FINISHES`. The catalog case varies `unlocking`, `runs` and `call`, and `src/templates/lift/AutoMovieEnvironmentLift.test.ts` checks the car and plate demands against the other lift declaration.

Defect: lines 36 to 39 take the first entrance with `const [first = ""]`, so an empty `entrances` record yields stops whose `entrance` is a fabricated empty string, where the clause requires faulty input to pass unchanged and be diagnosed by cause. Owner: Environments. Repair: omit the fallback and pass the empty record to the compiler.

The coupling table's breakpoints `-zone / 2` and `zone / 2` are chosen and derived in the package from `unlocking`, and the author cannot state them. Owner: Environments to decide whether the profile belongs in the compiler. The lift also inherits both defects of `Feature.demand`, and no case adds, removes or reorders stops to check the retained stops.

- satisfied: false
