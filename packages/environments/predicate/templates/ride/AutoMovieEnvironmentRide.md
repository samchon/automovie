# src/templates/ride/AutoMovieEnvironmentRide.ts#AutoMovieEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/clauses.md#api-composition

`trackedRide` calls `src/internal/templates/declareEnvironmentRide.ts`, which uses public `Track.section` for the rails and `Track.carrier` for the whole. The author states the path, the rails, each car with its rest distance, boarding site and stops, and the platform's length, width and thickness. The first car's fields stand beside the track, and the train follows in its order.

Each stated stop becomes one row that names its car, distance and boarding site and carries the platform's dimensions as length, depth and thickness. The template places no platform. A car without stops adds none. The first car is named `carrier` unless its id is stated, and an omitted gap or platform finish comes from the constant table `RIDE_PLATFORM.ts`, published as `AutoMovieEnvironmentDefaults.PLATFORM`. No kind of ride selects another value.

Cars are rows apart from the stops, so the moving bodies never merge with the platforms. `readCarrier.ts` in Geometry reads every car and stop by itself and reports an unknown car, a missing boarding site or a threshold beyond the gap at that stop. The others are kept. A missing car model stays on its named car, and `environmentInput.ts` reports it.

A train may repeat one car model. The compiler takes equal definitions as one through `publish` in `packages/compiler/src/internal/records/inputs/snapshotRoot.ts`, where an option set to undefined counts as omitted.

`src/templates/ride/AutoMovieEnvironmentRide.test.ts` reads the compiled rails and decks. `src/internal/test/carrierProfiles.test.ts` varies the rail pair. `trackedRide shares repeated train models when optional materials are undefined` in `src/internal/test/declarationFaults.test.ts` checks reuse and a conflict, and the same file checks an undefined gap and finish. `Ride.trackedRide reports the missing lead car and keeps the other with its stop` and the same case for the `tail` car in `src/internal/test/missingSources.test.ts` remove one car.

The missing lead and tail cases and the repeated train case with undefined materials passed locally. Full suites, independent review and CI remain open.

- satisfied: true

# src/templates/ride/AutoMovieEnvironmentRide.ts#AutoMovieEnvironmentRide.trackedRideSpace

## @evidence .agents/skills/contracts/clauses.md#api-composition

`trackedRideSpace` calls `src/internal/templates/declareRideSpace.ts`. Public `Track.section` delegates to `src/internal/primitives/declareRideSection.ts`, whose rail pair supplies the section id and the way id. Public `Fixture.placementSet` passes cars and stations in order through `declarePlacementSet.ts` and `asPartUse.ts` in the same directory. A raw part or reference becomes a use, and an existing use keeps its bindings. Public `Space.compose` delegates to `declareSpace.ts`, which adds the space tag and preserves the way, additional places, installations, child spaces, layout and location.

Each car keeps its rest distance, optional running site and location. A station keeps its location and either an authored frame or an `atStop` relation with its car, boarding site, side, edge and gap. A station with `at` names the platform by the single literal segment `stops/<id>` in the way's stop list. A framed station without `at` adds only the placement. In Geometry, `resolvePartSpace.ts#atStop` resolves the car and edge port and aligns the platform at the stated gap.

The author supplies a deck part or states the width, length, thickness and finish of a deck. In the second case `platformDeck` in the same file declares a box of that size. Its ports and site name places of the box and no distances. The port `base` lies at the least `y`, the site `top` at the greatest `y`, and the port `edge` at the least `x` and greatest `y`. All three have a zero offset. `projectPartLeafBounds.ts` in `packages/geometry/src/internal/part-model` reads those bounds from the shape, so an edited size moves them without a formula here. The declaration formerly divided the thickness and width by two for these frames, which the clause rejects. Those expressions and their helpers are gone.

An omitted finish comes from the constant `RIDE_PLATFORM.ts`, and nothing selects it by the kind of ride. A station's own gap precedes the platform's. The cars, stations and child spaces are separate occurrences under their own names, so replacing a car leaves the decks and the way.

`isDimensioned` in `declareRideSpace.ts` selects the box only when the part is undefined and a dimension is present. Stated dimensions pass through unchanged, including invalid values. Without a part or dimensions, `asPartUse` preserves the missing source for diagnosis. In Geometry, `assemblePartModel.ts` calls `projectPartLeafBounds` for the ports and site. A missing shape prevents projection. A missing car leaves framed stations in place and withholds only the platforms attached to it. `resolvePartSpace.ts` reports an unknown car, stop or site at the station's relation.

`src/templates/ride/AutoMovieEnvironmentRide.test.ts` checks the deck finish, a turned platform with its gap and a supplied deck. Its case `trackedRideSpace puts the base, edge and top of a dimensioned deck on its own bounds` compares two sizes and reads an unknown car beside a framed station. `Ride.trackedRideSpace withholds only the platform attached to a missing car` in `src/internal/test/missingSources.test.ts` has both kinds of station. The rail pair case in `src/internal/test/carrierProfiles.test.ts` runs through this function, and `src/internal/test/modelOccurrences.test.ts` removes a deck part whose dimensions remain.

The focused deck case initially omitted the rail placement from its expected list. `packages/geometry/src/internal/environment-runtime/environmentLayout.ts` places each section under the way and section names, here `["track", "track"]`. The corrected case passed for both deck sizes, all three projected frames, unchanged car and rail bounds, the missing car and undo. The finish, turning and supplied deck cases also passed. Full suites, independent review and CI remain open.

- satisfied: true
