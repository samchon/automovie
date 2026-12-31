# src/templates/layout/AutoMovieEnvironmentLayout.ts#AutoMovieEnvironmentLayout.create

## @evidence .agents/skills/contracts/clauses.md#api-composition

`create` calls only `src/internal/templates/declareEnvironment.ts`, which adds `type: "environment"` to the caller's fields. Seed, frame, north bearing, axes, choices, entries, nested space, control limits, sights, links, light sets, openings and couplings all pass by one spread. Nothing is defaulted, and the entries keep their order.

Entries refer to each other by anchor paths, in any order. `environmentLayout.ts` in Geometry resolves each entry when another needs it, so a forward reference stands. It reports an unknown anchor with the available names, and entries that wait for each other as one cycle. The entries outside the fault are placed. `readEnvironmentSource.ts` selects the entries by the declared choices and reports a second active entry with one id.

The compiler also evaluates what the layout declares about use. Control limits are collected by `collectSpaceControlLimits.ts` and give a finding with the active controls and the interval, without altering the motion. Links read the fixtures they name in `installEnvironment.ts`.

`src/executable/cases/layoutCreate.test.ts` checks a forward anchor, an unknown anchor, a cycle, a state change on a root axis and the north bearing. `binds the active copies of a gate threshold` in `src/templates/gate/AutoMovieEnvironmentGate.test.ts` checks a control limit on the layout, and the catalog varies the remaining fields.

An unaltered spread leaves no option untraced. The direct layout, both `Structure` functions and the Motions cases `nestedSpaces.test.ts` and `panelRooms.test.ts` have not run together on this revision, and independent review and CI are pending.

- satisfied: true

# src/templates/layout/AutoMovieEnvironmentLayout.ts#AutoMovieEnvironmentLayout.building

## @evidence .agents/skills/contracts/clauses.md#api-composition

`building` calls `src/internal/templates/declareEnvironmentBuilding.ts`, which uses public `Feature.finish`, `Feature.demand` and `Building.building`. Each room key becomes the room's id. `declareOutline` copies a rectangle, a polygon with holes or a list of edges field by field and passes an unknown type through for the compiler to name. Levels keep their id, elevation, height, edges, walls and open flag.

An opening names the rooms on both sides, or `null` for outdoors, and optionally an edge of the wall. Its offset is measured from the centre of that wall by the compiler. The omitted sill is zero. The omitted floor finish is the constant `BUILDING_FLOOR.ts`, published as `AutoMovieEnvironmentDefaults.FLOOR`. The opening's `kind` is a label and chooses neither default.

An opening has exactly one fill. Without one it is a void of the stated width and height. With one, `demandOpeningFill.ts` demands the mount port, the aperture site and the named joints of a supplied part and keeps its own slot limits. It returns any other model, and a missing or null one, as stated. The outline goes to the building separately, so no size is derived for the part. Geometry's `bindOpeningSizes.ts` combines the cut with the slot, and `environmentBuilding.ts` reports an ordinary model that exceeds the cut. Neither resizes the model.

A route uses the clear section that the posed leaf leaves, as traced for `Building.building`, so a shut door closes its own crossing and an open arch beside it stays usable. An unknown outline type is reported in `buildingWalls.ts` at `outline.type`, and a missing model by `environmentInput.ts` at the fill, while the other rooms and openings stand. Equal repeats of a fill are one definition under the compiler's rule.

`src/internal/test/declarationFaults.test.ts` covers a narrower cut, tighter caller limits and an unknown outline. `retains an ordinary model in an outlined opening` in `src/internal/test/carrierProfiles.test.ts` covers a model that is not a part. `src/executable/cases/layoutViews.test.ts` and the catalog cover the remaining options. `Layout.building reports a missing fill and keeps the window beside it` in `src/internal/test/missingSources.test.ts` covers a missing model, and `Layout.building keeps both occurrences of one supplied model` in `declarationFaults.test.ts` a repeated one.

These paths answer the clause in full. A run of these cases and of the Motions cases `placedBuilding.test.ts` and `panelRooms.test.ts`, independent review and CI are all outstanding.

- satisfied: true

# src/templates/layout/AutoMovieEnvironmentLayout.ts#AutoMovieEnvironmentLayout.lift

## @evidence .agents/skills/contracts/clauses.md#api-composition

`lift` calls `src/internal/templates/declareEnvironmentLift.ts`, which uses public `Track.carrier` and `Feature.demand`. The author states the stops, rest state, gap, landing depth, wall, slab, pit, overhead, car, entrances, call plate and `unlocking`. An omitted pit or overhead is zero, and the finishes of shaft and landings come from the constant `LIFT_FINISHES.ts`. Without a named entrance a stop uses the first one listed, and without `runs` the car runs by that entrance's site.

`unlocking` is required. A number is declared as the window `{ halfWidth, plateau: 0.5 }`, the shape that the field documents, and rows pass as written. `resolveEnvironmentCoupling.ts` in Geometry makes the profile and reports a width that is not positive. An earlier fallback of 0.35 m came from a European lift standard. It is gone, and `src/executable/internal/ENVIRONMENT_LAND_RECIPES.ts` states its own value.

The car is one row and each stop another, with its own landing, doors and plate. A coupling makes a landing joint follow the car's joint at the same place in the list, and only while the car stands at that stop. The doors at the other stops therefore stay shut, and `installEnvironment.ts` admits a crossing only at a stop that is occupied and open.

Sites, joints and the plate's mount are demanded by the caller's names from a supplied part use. Any other source passes unchanged. A missing car, door or plate stays on its row and is reported by `environmentInput.ts`, with the remaining rows kept. An omitted plate adds no fitting. An unknown entrance is reported at its stop. No entrance is invented.

`src/internal/test/carrierProfiles.test.ts` varies `unlocking` and faults a named site and joint. `src/internal/test/declarationFaults.test.ts` checks empty entrances, stop edits, reuse and `Layout.lift moves only the supplied door at the occupied landing`. `Layout.lift reports a missing landing door and keeps the other stops` in `src/internal/test/missingSources.test.ts` removes a door. The Motions case `conveyance-lift-landings` plays the lift.

The occupied-door case initially reported inconsistent wall positions. In Geometry, `environmentCarrier.ts#readDoors` now sizes the casing from the resting and declared open doors while `openingFill.ts` measures the passage at the sampled pose. The occupied-door, profile, missing-door and stop-edit cases passed in focused runs. The Motions case `packages/motions/src/executable/cases/staged/places/placedLift.test.ts#binds the car, landing aperture and call height to the same catalogue draw` also passed with the repeated models at later stops. Full suites, independent review and CI remain open.

- satisfied: true
