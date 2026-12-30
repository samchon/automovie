# src/primitives/AutoMovieEnvironmentTrack.ts#AutoMovieEnvironmentTrack.section

## @evidence .agents/skills/contracts/clauses.md#api-composition

`section` calls only `src/internal/primitives/declareRideSection.ts`, which now declares the rails as `pair: { gauge, width, height }` and computes no vertex, with `segments` and `finish` defaulting to `RIDE_RAIL`. Geometry lowers the pair in `packages/geometry/src/internal/environment-runtime/carrierPairOutlines.ts`, which reports a nonpositive or non-finite dimension and a gauge no wider than a rail at its field. The catalog case varies `segments` and `finish`. The rail pair case in `src/internal/test/carrierProfiles.test.ts` builds its section through this function inside `Track.carrier`, changes each dimension, compares with a fresh compiler and reads each faulty field beside a sound neighbor. The local vertex derivation is repaired.

In earlier checks the compiler produced separate rail outlines for the stated gauge and section size and reported each invalid dimension at its own field.

The exported `AutoMovieEnvironmentDefaults.RAIL` and this builder refer to the same `RIDE_RAIL.ts` table. Omission supplies 32 segments and steel with color `#696f7d`, metallic 0.55 and roughness 0.52. The fixed section id `track` links `Ride.trackedRideSpace` car and stop relations to their way. The existing pair observations precede the changes to both ride source paths. Verification must compare those two consumers and a direct carrier with the same dimensions and neighboring platform on the reviewed revision.

- satisfied: false

# src/primitives/AutoMovieEnvironmentTrack.ts#AutoMovieEnvironmentTrack.carrier

## @evidence .agents/skills/contracts/clauses.md#api-composition

`carrier` calls only `src/internal/primitives/declareCarrier.ts`, which adds `type: "carrier"`, wraps each car model with the neutral `src/internal/primitives/asCarModel.ts`, and passes sections through as stated. `src/internal/test/catalogCoverage.test.ts` checks named entrances and direct joints at open poses, an unknown entrance, and an inline model declaration, a supplied model and both of their references retained as given. `src/internal/test/carrierProfiles.test.ts` runs a raw part as a car beside a declared rail pair through this function. The earlier untraced supplied-model branch is covered.

`src/internal/primitives/declareCarrier.ts` passes the normalized cars, door fills and fittings through one `src/internal/primitives/shareModels.ts` function per carrier. It keeps the first definition and each occurrence's location and leaves conflicting definitions for diagnosis. In `src/internal/test/declarationFaults.test.ts`, `Track.carrier shares one supplied model across the car and both call plates` and `Track.carrier keeps reused landing doors distinct from a conflicting definition` formerly reported duplicate ids for equal uses. Both matched explicit references at low and high stops after the change, while the wider jamb under the same id still failed.

Config previously rejected calls outside the permitted declaration layers. The carrier now owns the model registry. The inventory and layer checks subsequently passed. Earlier registry checks covered car, door and plate reuse and a conflicting definition.

In those checks the car and both plates shared a definition while their placements stayed distinct. Replacing a door with a conflicting model still failed.

A missing car reaches `asCarModel.ts` before `shareModels.ts`. A missing stop door or fitting reaches the registry directly. The two membership tests could throw before independent cars or stops reached compilation. The conversion and registry now forward a missing model without wrapping it, registering an id or changing the other occurrences. The shared door and plate cases above use definitions or references. Missing sources and unchanged neighboring stops remain unverified.

- satisfied: false

# src/primitives/AutoMovieEnvironmentTrack.ts#AutoMovieEnvironmentTrack.trackedRideSpace

## @evidence .agents/skills/contracts/clauses.md#api-composition

`trackedRideSpace` calls `src/internal/primitives/declareTrackedRideSpace.ts`, which uses only the public `Fixture.placementSet` and `Space.compose` and assigns `ways` as stated. `Track.trackedRideSpace handles keyed car and platform edits beside a missing way` in `src/internal/test/editedSpaces.test.ts` adds, removes and reorders cars, turns the way, moves a platform and reads a missing way reported while another car stands.

In earlier checks car edits and a platform move followed the rotated way. A missing way left the independent car standing.

Each car keeps its name, part, way, rest distance and optional running site. Moving placements precede fixed platforms. A missing part previously interrupted `Fixture.placementSet` before the platforms reached `Space.compose`. The common `asPartUse.ts` mapping keeps the missing part at the car's path and leaves the platform list intact. `bindPartSpace.ts` attributes the missing source to `places[i].use.part` in car order. The compiler skips assembly of the bad use independently of binding the following fixed platform. The missing-way control in `src/internal/test/editedSpaces.test.ts` keeps a valid car source. It does not cover a platform retained beside a missing car source.

- satisfied: false
