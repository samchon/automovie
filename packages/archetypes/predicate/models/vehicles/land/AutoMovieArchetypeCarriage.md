# src/models/vehicles/land/AutoMovieArchetypeCarriage.ts#AutoMovieArchetypeCarriage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A closed body hangs on irons over the hind axle and on a post over the front one. It has a bench, two hinged doors with glazed windows, and a driver's box on a boot over the front wheels. Turning front axle, pole, doors and wheels are declared joints, and springs and brake are not modelled.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The body's front wall follows a declared distance law: how far a front wheel's outer edge reaches from its pivot. The pole's pitch ends where its tip meets the ground and where it comes under the boot, both read by the compiler. Wall, bench and stile thicknesses are named authored measures.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases measure the museum's length and width on the finished parts, turn the front axle to 40° with a door open and keep the wheels clear of body and door, and refuse a door too wide for the body. The cart tests compare it with the carriage kind.

- satisfied: true
