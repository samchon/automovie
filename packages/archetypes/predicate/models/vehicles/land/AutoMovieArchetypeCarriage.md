# src/models/vehicles/land/AutoMovieArchetypeCarriage.ts#AutoMovieArchetypeCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A closed body hangs on irons over the hind axle and on a post over the front one. It has a bench, two hinged doors with glazed windows, and a driver's box on a boot over the front wheels. The pole pitches on a pin between two hounds ahead of the turning front axle, so its own end never reaches the post. Front axle, pole, doors and wheels are declared joints, and springs and brake are not modelled.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Two declared distance laws place what the front gear moves under: how far a front wheel's outer edge reaches from its pivot, and how far the footboard's front corner lies from the pole's hinge. The pole's pitch ends where its tip meets the ground and where it comes under that corner's height, both read by the compiler. Every wall, gap, rail and seat measure is a dimension that an author can state, with an authored value where none is stated.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases measure the museum's length and width on the finished parts, turn the front axle to 40° with a door open and keep the wheels clear of body and door, and refuse a door too wide for the body. The cart tests compare it with the carriage kind. Newer ones raise the pole to its end, straight and with the axle turned, and keep it clear of footboard and post, and state another wall, bench and hinge; CI has not run these yet.

- satisfied: false
