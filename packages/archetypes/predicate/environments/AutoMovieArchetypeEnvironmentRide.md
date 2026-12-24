# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The car is a chassis on four wheels at track height under a floor with a bench, its back, a front and a far side. A `seat` site and a `boarding` surface on +X serve the rider, and an author may add a lap bar on a hinge. The car changes no layout of the track.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Its sizes are dimensions with authored references, bound by the room its wheels, seat and way in need. Sheet thicknesses and the lap bar's place are named authored measures. Without a mass from its author no physics is claimed for it.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The ride test asks for a box above the track-height origin, a level threshold on +X and a seat that faces +Z. It also stands a wider car with a lap bar on its wheels and refuses wheels that do not fit under the floor. Riding through a track is asked with this same car.

- satisfied: true

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The path, the rail, the car with its boarding site, its rest distance and each named stop are handed on as one `ride`. A stop becomes a station bound to the single car `carrier`, so its threshold is a relation to the car and not a coordinate.

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Poses along the path, the rail meshes and the check of the platforms against the whole return track are left to the environment compiler. What is chosen here is the finish of the rail and the platforms and 32 segments around the rail.

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The test `AutoMovieArchetypeEnvironmentRide.test.ts` asks for the car at its rest distance, a stop at the threshold of the car held there, one walkable platform per stop, two rails at the stated gauge and clearance of the platform all along the track. It also asks that a car without a boarding surface and a stop past the end of the path are refused.
