# src/templates/structure/AutoMovieEnvironmentStructure.ts#AutoMovieEnvironmentStructure.building

## @evidence .agents/skills/contracts/clauses.md#api-composition

`building` calls `src/internal/templates/declareBuildingSpace.ts`, which uses the public `Layout.create` and `Layout.building` for one place entry, defaults its identifiers to `"building"` and `"<id>-layout"`, and passes entries, places, openings and children through. The catalog case varies those optional inputs and `buildingId`.

Defect: the building content is the output of `Layout.building`, so this composition carries the locally derived outline bound of `src/internal/templates/demandOpeningFill.ts`, the local `Math.min` merge and silent demand drop of `Feature.demand`, and the relabelling of an unknown footprint type. Owner: Environments, with the compiler owner for the bound. Repair: fix `Layout.building`, then recheck this function with a filled outlined opening.

- satisfied: false

# src/templates/structure/AutoMovieEnvironmentStructure.ts#AutoMovieEnvironmentStructure.lift

## @evidence .agents/skills/contracts/clauses.md#api-composition

`lift` calls `src/internal/templates/declareLiftSpace.ts`, which uses the public `Layout.create` and `Layout.lift`, defaults its identifiers to `"lift"` and `"<id>-layout"`, and passes entries, places, openings and children through. The catalog case varies those optional inputs and `liftId`.

Defect: its content is `Layout.lift`, so an empty `entrances` record arrives as a fabricated `entrance: ""`, and the cab and call plate inherit the demand defects of `Feature.demand`. Owner: Environments. Repair: fix `Layout.lift`, then pass the empty record and a stop removal through this composition.

- satisfied: false
