# src/primitives/AutoMovieEnvironmentTrack.ts#AutoMovieEnvironmentTrack.section

## @evidence .agents/skills/contracts/clauses.md#api-composition

`section` calls only `src/internal/primitives/declareRideSection.ts`, which declares the rails as `pair: { gauge, width, height }` with a segment count and a finish. No outline vertex is made in this package. `carrierPairOutlines.ts` in Geometry lowers the pair and reports a nonpositive or non-finite dimension, or a gauge no wider than a rail, at its own field.

The author states the gauge and both rail dimensions. Segments and finish may be omitted and then come from `RIDE_RAIL.ts`, one constant table published as `AutoMovieEnvironmentDefaults.RAIL`. Its values apply to every omitted rail alike. The ride's name, kind or path never selects them, and a stated value replaces each one separately.

The section always has the id `track`. `Ride.trackedRideSpace` uses that id for the way, its stops and its cars, so the name is a fixed key of the declaration and not an assumption about the ride.

The clause is met by a declared pair and one constant table.

- satisfied: true

# src/primitives/AutoMovieEnvironmentTrack.ts#AutoMovieEnvironmentTrack.carrier

## @evidence .agents/skills/contracts/clauses.md#api-composition

`carrier` calls only `src/internal/primitives/declareCarrier.ts`. It adds `type: "carrier"` and turns a raw part or part reference on a car into a use through `asCarModel.ts`. A supplied use, model declaration or model reference stays the caller's object. The way, casing, sections, stops, doors, fittings and couplings pass unchanged, and the helper computes no position.

Cars and stops are separate rows with their own ids, so the moving body is never merged with the landings around it. Each stop names its car, entrance or boarding site, gap and landing dimensions. Geometry's `readCarrier.ts` reads the car's named sites and joints. In `installEnvironment.ts`, a fixture with stops is open only where a stop is both occupied and open. A car at one landing therefore opens no other.

A train or a set of landings may state one model several times. `publish` in `packages/compiler/src/internal/records/inputs/snapshotRoot.ts` takes an equal later definition as the first one. A different definition under one id gives a `duplicate` finding with both positions and leaves the first. Two carriers have separate scopes. A missing model stays on its car or stop, and `environmentInput.ts` reports that use and continues.

The independent carrier fixture now states the panel color and roughness that their absence previously caused the compiler to report.

- satisfied: true

# src/primitives/AutoMovieEnvironmentTrack.ts#AutoMovieEnvironmentTrack.trackedRideSpace

## @evidence .agents/skills/contracts/clauses.md#api-composition

`trackedRideSpace` calls `src/internal/primitives/declareTrackedRideSpace.ts`, which uses only public `Fixture.placementSet` and `Space.compose`. Each car keeps its name, part, way, rest distance, optional running site and location. The platforms follow the cars as stated, and the ways are assigned unchanged. No point on a way is evaluated here.

A platform either stands by an authored frame or is attached by `atStop`. The second form names its way, stop, car, boarding site, side and edge, so it follows an edited stop without a second coordinate. Cars and platforms remain separate placements under literal names, and a slash inside a name does not split it.

`resolvePartSpace.ts` in Geometry resolves both relations. It reports an unknown way, stop or car, a stop that names another platform, a missing boarding site and a negative gap at the field concerned. A missing car source is reported at that car's use by `bindPartSpace.ts`. An attached platform depends on its car and cannot be placed without it, whereas a framed platform and the other cars remain.

- satisfied: true

