# src/models/architecture/interior/AutoMovieArchetypeRefrigerator.ts#AutoMovieArchetypeRefrigerator.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An open fridge with four glass shelves stands over an open freezer, parted by a divider, and each has a door with a handle bar on two mounts that its hinge carries. The shelves are one repeat that the compiler spaces evenly, and a mount ends where the compiler's cast meets the door.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The freezer takes the maker's share of the volume as its share of the inside height, written as the quotient of the two litre figures. Wall, shelf and handle thicknesses are named authored values, and the other heights are sums and differences of them and the author's measures. No parameter of `cabinet-and-appliance/createRefrigeratorArchetype.ts` reaches those thicknesses, the four shelves or the glass's density; each becomes an input with a default.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Cases open the fridge's door by 90 degrees and measure it standing out by its width, find an open room behind the freezer's door and hold each handle's mount to its door. A unit test finds the hinge on the model's `+X` side with the handle moving along, and the freezer door staying shut.

- satisfied: true
