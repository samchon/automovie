# src/templates/ride/AutoMovieEnvironmentRide.ts#AutoMovieEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/clauses.md#api-composition

`trackedRide` calls `src/internal/templates/declareEnvironmentRide.ts`. It builds the carrier from the caller's path, the cars and train, stops keyed by station, and landing sizes from the platform. The catalog case varies `id` and `train`.

Defect 1: its rails come from the public `Track.section`, which computes section vertices in the package, so this declaration carries that local derivation. Owner: the interface, compiler and Environments owners. Repair: the declared rail pair stated for `Track.section`.

Defect 2: platform defaults are applied by spreading `platform` over `RIDE_PLATFORM`, so a present but undefined `finish` or `gap` overwrites the default. A landing then gets `finish: undefined`, although the landing type requires a finish, and the type settings here allow that spelling. This is read from the source and no case runs it. Owner: Environments. Repair: default each field with `??`.

- satisfied: false

# src/templates/ride/AutoMovieEnvironmentRide.ts#AutoMovieEnvironmentRide.trackedRideSpace

## @evidence .agents/skills/contracts/clauses.md#api-composition

`trackedRideSpace` calls `src/internal/templates/declareRideSpace.ts`, which places cars and station decks through the public `Fixture.placementSet`, states a way with its stops and passes optional layout, places, openings and children through. The working tree passes every field of the deck finish, and `src/templates/ride/AutoMovieEnvironmentRide.test.ts` adds a case for it that no full round has run.

Defect 1: rails come from `Track.section` and so carry its local section vertex computation. Owner: as stated for `Track.section`.

Defect 2: `platformDeck` computes frame offsets in the package: the `base` port and `top` site sit at minus and plus half the `thickness`, and the `edge` port at minus half the `width`. The clause names frame offsets as a result that must not be derived locally. Cause: no declared platform form lets the compiler place these from the deck's size. Owner: the interface, compiler and Environments owners. Repair: declare the deck and its named faces and let the compiler derive the frames, or require the caller's platform part.

- satisfied: false
