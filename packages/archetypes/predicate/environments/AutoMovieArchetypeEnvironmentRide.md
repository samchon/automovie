# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The car is five boxes joined face to face, a `seat` site and a `boarding` surface of 0.2 m by 0.8 m on +X, all stated in the model's own frame at track height. The model id is the only option and changes no layout.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Every size and offset is an authored literal of a scenic proxy. The declaration states no mass, so no physics is claimed for it.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The ride test asks for a box above the track-height origin, a level threshold on +X and a seat that faces +Z. Riding through a track is asked with this same car.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The path, the rail, the car with its boarding site, its rest distance and each named stop are handed on as one `ride`. A stop becomes a station bound to the single car `carrier`, so its threshold is a relation to the car and not a coordinate.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Poses along the path, the rail meshes and the check of the platforms against the whole return track are left to the environment compiler. What is chosen here is the finish of the rail and the platforms and 32 segments around the rail.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The test `AutoMovieArchetypeEnvironmentRide.test.ts` asks for the car at its rest distance, a stop at the threshold of the car held there, one walkable platform per stop, two rails at the stated gauge and clearance of the platform all along the track. It also asks that a car without a boarding surface and a stop past the end of the path are refused.
