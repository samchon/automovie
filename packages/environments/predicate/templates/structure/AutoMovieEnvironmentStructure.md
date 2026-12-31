# src/templates/structure/AutoMovieEnvironmentStructure.ts#AutoMovieEnvironmentStructure.building

## @evidence .agents/skills/contracts/clauses.md#api-composition

`building` calls `src/internal/templates/declareBuildingSpace.ts`, which uses public `Layout.building`, `Layout.create` and `Space.compose`. The building is the first entry and the caller's entries follow in order. Seed, frame, axes and choices go to the layout. Placements, installations and child spaces go to the space, and the location to the space and the building's entry. The entry is named `building` and the layout after the space unless the author names them.

A fill can come from two places, and only one may hold an opening. Either the level states it, or an installation in `openings` names a bare opening by entry, level and opening. `layPartSpace.ts` in Geometry gives a `conflict` finding when the named opening holds a model already, and `resolvePartSpace.ts` refuses a second installation at one path. An unknown path is reported at the installation. An installation whose cut is refused leaves no hole in the wall, so it cannot become a way through.

Installed leaves and child spaces keep their own paths. `installEnvironment.ts` reads the pose of the addressed leaf for its links alone, and a keyed child replaced under `byKey` leaves its siblings bound to the shared space. The layout's frame turns the building and its entries, and direct placements and children keep their own frames.

A null or omitted model on one level stays at its opening through `demandOpeningFill.ts`. The other levels, entries and children still reach the compiler, which reports that use. Models repeated inside the building are one definition when they are equal, and another entry has its own scope.

`Structure.building carries the cut and a tighter caller bound to the mounted filling` in `src/internal/test/declarationFaults.test.ts` tests nested limits. `retains an ordinary model in an outlined opening` in `src/internal/test/carrierProfiles.test.ts` tests a model that is not a part through this function, and the catalog varies its lists. `Structure.building selects one of two entries with one id and turns the layout alone` in `src/internal/test/conditionalLayouts.test.ts` covers the choice and the frame. `Structure.building reports a missing fill and keeps the window beside it` in `src/internal/test/missingSources.test.ts` covers a nested missing model. `Structure.building shuts the leaf of one of two equal buildings and keeps the other open` in `src/internal/test/controlIsolation.test.ts` covers the pose.

The verdict follows from the three public calls and the two checks on a second fill. A run of these cases and of the Motions consumer `nestedSpaces.test.ts`, independent review and CI remain.

- satisfied: true

# src/templates/structure/AutoMovieEnvironmentStructure.ts#AutoMovieEnvironmentStructure.lift

## @evidence .agents/skills/contracts/clauses.md#api-composition

`lift` calls `src/internal/templates/declareLiftSpace.ts`, which uses public `Layout.lift`, `Layout.create` and `Space.compose`. The lift is the first entry, named `lift` unless stated otherwise, and the caller's entries follow. Seed, frame, axes and choices belong to the layout, and placements, installations and child spaces to the space. The template turns no stop and moves no child.

All dimensions, the car, the doors and the required `unlocking` come from `input.lift` and are treated as traced for `Layout.lift`. A stop may name an anchor of another entry. Because the entries share one layout, that anchor is resolved with the frame and the choices in force, and an anchor of an entry that does not stand is reported at the stop's lift.

The cab, landings and child spaces have separate paths. Posing the cab opens the doors at the stop it occupies and changes no child. A door model repeated at several stops counts as one definition when the statements are equal. A missing car, door or plate stays on its row, so the layout, the extra entries and the children are still declared and compiled.

`Structure.lift shares one supplied model across the car and both call plates` in `src/internal/test/declarationFaults.test.ts` tests the nested reuse, and the same file passes empty entrances and stop edits. `src/internal/test/carrierProfiles.test.ts` varies `unlocking` and faults a named site and joint through this function. `Structure.lift follows the anchor of the entry selected for its stop in a turned layout` in `src/internal/test/conditionalLayouts.test.ts` covers a conditional anchor. `Structure.lift reports a missing landing door and keeps the other stops` in `src/internal/test/missingSources.test.ts` keeps an independent child.

Focused runs passed for the repeated model, stop edits, profiles, conditional anchor and missing landing door. The related Motions case `packages/motions/src/executable/cases/staged/places/nestedSpaces.test.ts#runs a lift with a supplied platform` passed through `Layout.lift`. Full suites, independent review and CI remain open.

- satisfied: true
