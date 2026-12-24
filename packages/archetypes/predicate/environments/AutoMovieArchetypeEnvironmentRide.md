# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.coasterCar

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The car is a chassis on four wheels at track height under a floor with a bench, its back, a front and a far side. A `seat` site and a `boarding` surface on +X serve the rider, and an author may add a lap bar on a hinge. The car changes no layout of the track.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Its sizes are dimensions with authored references, bound by the room its wheels, seat and way in need. Sheet thicknesses and the lap bar's place are named authored measures. Without a mass from its author no physics is claimed for it.

What is fixed: the sheet thicknesses, the places of the seat and the way in along the car, the wheels' share of the length, the lap bar's place and travel and the colours are constants in `src/internal/ride-vehicles/coasterCarEnvironmentRideArchetype.ts`, and no author can state another. The repair makes each a parameter with today's value as its default.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The ride test asks for a box above the track-height origin, a level threshold on +X and a seat that faces +Z. It also stands a wider car with a lap bar on its wheels and reports wheels that do not fit under the floor. Riding through a track is asked with this same car. The cases that state a fault now ask for the drawn result beside it, and no run has shown that yet. Repair: read these tests in the next CI run.

- satisfied: false

# src/environments/AutoMovieArchetypeEnvironmentRide.ts#AutoMovieArchetypeEnvironmentRide.trackedRide

## @evidence .agents/skills/contracts/environments.md#environment-compiler-boundary

The path, the rail, the car with its boarding site, its rest distance and each named stop are handed on as one `ride`. A stop becomes a station bound to the single car `carrier`, so its threshold is a relation to the car and not a coordinate.

- satisfied: true

## @evidence .agents/skills/contracts/environments.md#no-hidden-calculation

Poses along the path, the rail meshes and the check of the platforms against the whole return track are left to the environment compiler. What is chosen here is the finish of the rail and the platforms, 32 segments around the rail and no gap between car and platform.

What is fixed: `src/internal/environment-declaration/declareEnvironmentRide.ts` holds these as literals, and no author can state another. The repair makes each a parameter with today's value as its default.

- satisfied: false

## @evidence .agents/skills/contracts/environments.md#feature-promise-test

The test `AutoMovieArchetypeEnvironmentRide.test.ts` asks for the car at its rest distance, a stop at the threshold of the car held there, one walkable platform per stop, two rails at the stated gauge and clearance of the platform all along the track. It also asks that a car without a boarding surface and a stop past the end of the path are reported.

What is not tested: that the platform takes the length, width and thickness its author states.

- satisfied: false
