# src/templates/structure/AutoMovieEnvironmentStructure.ts#AutoMovieEnvironmentStructure.building

## @evidence .agents/skills/contracts/clauses.md#api-composition

`src/internal/templates/declareBuildingSpace.ts` calls public `Layout.building` for the first place entry. Its id is `buildingId` or `building`. The space and this entry share the source location. The caller's entries follow in order. The template now forwards the shared `frame`, `axes` and `choices` fields to the layout. Conditional neighbors previously had no initial selection through this wrapper. `readEnvironmentSource.ts` selects the entries before reserving names. The public catalog still needs to vary the frame and state independently while keeping the opening target and direct child frame fixed. Public `Layout.create` adds the environment tag through `declareEnvironment.ts`, retaining the seed and the layout id, which defaults to the space id followed by `-layout`.

Public `Space.compose` adds the space tag through `src/internal/primitives/declareSpace.ts`. It keeps the space id, layout, children and placements, defaulting the latter to an empty list. A layout fill belongs to its wall. A separate installation names a bare opening by entry, level and opening, with its own part use, cut, mount, passage site and controls. The template forwards that list unchanged, so a duplicate target or unknown path reaches the compiler. Child names, frames, keys, bindings and replacements remain scoped to their own occurrences. The catalog variations predate the layout frame, state axes and initial choices.

`retains an ordinary model in an outlined opening` in `src/internal/test/carrierProfiles.test.ts` runs a filling that is not a part use through this function and reads a missing aperture, a missing joint and an oversize width or height each reported once at the filling. The defect inherited from `Layout.building` is repaired by the Geometry check named there.

In earlier checks the nested building kept the caller's tighter bound. An ordinary filling outside the stated outline produced one finding for each tested oversize dimension.

`src/internal/templates/declareBuildingSpace.ts` keeps the level entries in the layout produced by `Layout.create`. The nested filling reaches Geometry through `Layout.building` with its authored outline and slot. `Structure.building carries the cut and a tighter caller bound to the mounted filling` in `src/internal/test/declarationFaults.test.ts` checks a frame 1 m wide and 2 m high against a cut 0.8 m wide or 1.75 m high and against stricter slot limits. It checks one finding on the failing axis, unchanged bounds, a fresh compile and restoration.

Earlier checks passed for the nested cut, complete slot demand, both misfit axes, catalog variations, repeated models and ordinary fillings.

`AutoMovieCompiler.environment.compile` passes the space to Geometry's `src/internal/environment-runtime/readEnvironmentSpace.ts`. The nested layout uses the same `bindOpeningSizes.ts` selector as a direct building. The test reader in `src/internal/test/declarationFaults.test.ts` compares placement bounds and obtains the independent neighbor through `environment.display`. The full structure checks and Motions' `nestedSpaces.test.ts` still need confirmation on the independently reviewed revision.

The previous nested checks matched any duplicate and only the end of the demand path. `src/internal/test/declarationFaults.test.ts` now locates the second model id, compares the two mounted frames with explicit references and requires the effective limit at the building's `ground/exit` slot. `src/internal/test/carrierProfiles.test.ts` checks each ordinary filling error under `space.layout.entries.building` and compares the independent placement across all four faults. The earlier observations do not cover these stricter assertions.

An omitted model inside an explicit fill could stop `Layout.building` before the space acquired its other entries. In Environments, `demandOpeningFill.ts` skips demands on an absent model and `declareBuilding.ts` delegates registration to `shareModels.ts`. The nested finding, preservation of siblings and isolation of an independently controlled copy remain unverified.

A null model on the first level could interrupt `Layout.building` before `Layout.create` and `Space.compose` received the sibling entries. The revised `demandOpeningFill.ts` and `shareModels.ts` leave the source at the opening and continue with the remaining levels. The enclosing space does not supply a substitute. The raw missing-model case in `packages/compiler/src/AutoMovieCompilerEnvironment.test.ts` has no enclosing space. The nested path through `space.layout`, its other installed opening and both keyed child frames still require public observations after correction.

- satisfied: false

# src/templates/structure/AutoMovieEnvironmentStructure.ts#AutoMovieEnvironmentStructure.lift

## @evidence .agents/skills/contracts/clauses.md#api-composition

`lift` calls `src/internal/templates/declareLiftSpace.ts`, which uses the public `Layout.create` and `Layout.lift`. The catalog variations predate the layout frame, state axes and initial choices. `src/internal/test/declarationFaults.test.ts` passes empty entrances and a stop removal and reorder through this composition. The template leaves missing entrance names for the compiler.

The inherited coupling profile is now declared, not derived, and `src/internal/test/carrierProfiles.test.ts` varies numeric and custom `unlocking` with a declared call plate and faults a named site and joint of a supplied car through this composition.

`Structure.lift shares one supplied model across the car and both call plates` in `src/internal/test/declarationFaults.test.ts` exercises the nested `Layout.lift` and `Track.carrier` calls. The same car and fitting definition previously caused duplicate findings under the shaft. In earlier checks the two fittings had distinct bounds and agreed with explicit references.

Earlier checks also found that the compiler selected the right landing for the supplied profile in the nested shaft.

`declareLiftSpace.ts` now passes the layout and the separate lists of placements, installations and children through public `Space.compose`. The nested lift still needs an observation with the same inputs as a direct space. The template defaults the placed id to `lift` and the layout id to the space id with `-layout` appended. It keeps the seed on the layout, copies the location to the entry and space, appends extra entries and retains supplied placements, openings and children. The template also forwards `frame`, `axes` and `choices` to `Layout.create` so a conditional stop anchor can be selected in a turned layout. The assembly never rotates a stop or moves a child itself. The catalog still needs a named sill and an independent child across these state and frame changes. A missing source in `Layout.lift` could prevent those siblings from reaching compilation. The revised car, door and fitting mappings forward such sources before demanding roles or registering ids. The nested reuse check in `src/internal/test/declarationFaults.test.ts` needs a separate observation of the compiler's fitting path and the independent child after a source fault.

- satisfied: false
