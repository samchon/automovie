# src/templates/ride/AutoMovieEnvironmentRide.ts#AutoMovieEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/clauses.md#api-composition

`trackedRide` calls `src/internal/templates/declareEnvironmentRide.ts`. The template delegates the train to `Track.carrier`, which shares equal car models across the consist. Platform `gap` and `finish` default with `??`, and `src/internal/test/declarationFaults.test.ts` checks that explicit `undefined` equals omission in the declaration and the compiled result. The rails come from the public `Track.section`, which now declares a rail pair, and the rail pair case in `src/internal/test/carrierProfiles.test.ts` changes `gauge`, `width` and `height` through this function and reads each faulty field. `src/templates/ride/AutoMovieEnvironmentRide.test.ts` reads the outlines from the compiled track. The catalog case varies `id` and `train`. The local vertex derivation is repaired.

Config previously rejected calls outside the permitted declaration layers. Repeated train cars now reach the same registry as a direct carrier. The inventory and layer checks subsequently passed. Earlier checks passed for repeated models and all three platform and deck cases.

In those checks the compiled rails and deck retained their declared finish and spacing when the train reused a car model.

The first car defaults to id `carrier`. Further cars keep their own ids and rest distances. A car without stops adds no landing. Each stated stop names its car and boarding site and keeps the platform length, width as depth, thickness, finish and gap. `Track.carrier` previously threw on a missing model before the remaining cars reached compilation. `asCarModel.ts` and `shareModels.ts` now leave it on the named car with its rest distance. The repeated train case in `src/internal/test/declarationFaults.test.ts` checks equal sources. The missing-car finding and continued use of independent stops have no recorded result after the registry change.

- satisfied: false

# src/templates/ride/AutoMovieEnvironmentRide.ts#AutoMovieEnvironmentRide.trackedRideSpace

## @evidence .agents/skills/contracts/clauses.md#api-composition

`trackedRideSpace` calls `src/internal/templates/declareRideSpace.ts`, which places cars and decks through the public `Fixture.placementSet` and states the way and stops. The deck's port and site frames are now declared as divisions of `thickness` and `width` for the compiler to resolve, so that derivation is repaired. `src/templates/ride/AutoMovieEnvironmentRide.test.ts` checks the deck finish, a turned platform with its gap and a supplied deck. The rails come from the public `Track.section` as a declared pair, and the rail pair case in `src/internal/test/carrierProfiles.test.ts` changes each dimension and reads each faulty field through this function. The local vertex and deck frame derivations are repaired.

In earlier checks the waiting deck changed independently of the rolling stock. Omitting the deck part while keeping the authored dimensions preserved those dimensions.

The ride now passes the way, car and deck placements, additional places, openings, children and source location to public `Space.compose`. The `layout` field accepts `IAutoMoviePartSpace.Layout` so the compiler can bind frame and entry expressions. The previous type allowed only concrete numbers. When the entire platform input is absent, each station keeps its own missing source. Reading the gap previously interrupted assembly in that case. The layout bindings and station findings still need public compiler observations with an independent car and child.

The car's `along` relation names its way, rest distance and optional running site. A framed station keeps its frame. Otherwise `atStop` names the car, boarding site, side and edge, with station gap taking precedence over platform gap. A stated `at` publishes a stop. `platformDeck` keeps the supplied part or declares the requested box and its expression frames. Previously a missing part with no authored dimensions produced a box with undefined spans. That case now stays a missing source under the platform's use. A dimensioned deck still uses the declared spans, including faulty values. Its placement name is one literal `stops/<id>` segment shared by the way stop and the platform, even when the station id contains a slash. The missing platform case still needs an observation of the compiler finding and independent car. `src/internal/test/modelOccurrences.test.ts` covers removal of a deck part when dimensions remain. A missing car source previously interrupted the separate `Fixture.placementSet` path before the deck was bound. The shared `asPartUse.ts` mapping retains the faulty use, its named way and the independently declared station. `bindPartSpace.ts` keeps the car index when rebasing the missing source to `places[i].use.part`. The framed deck has a separate placement. A deck attached by `atStop` still depends on its named car. The deck placements and findings for both relations remain unverified after correction.

- satisfied: false
