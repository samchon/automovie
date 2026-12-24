# src/models/animals/wildlife/AutoMovieArchetypeFrog.ts#AutoMovieArchetypeFrog.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The bodies, limbs and joints of `build` are declared, with the trunk as the root link and four feet. The default has a trunk, a head with two eyes and ten leg bones. The spring that throws the frog belongs to the hop, not to the model.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Each place is a share of the stated snout-to-vent length that `build` lets the author change; the default's trunk and head together span exactly that length. The hip turns about three axes, the knee flexes and turns the shank about itself and the ankle is a pin, as the named model of a jumping frog needs. No measured end of these turns was found, so none is stated. The compiler lays the bones and divides the mass by volume.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The frog cases stand its four feet on the floor, measure trunk and head at the stated length, find the hind knee ahead of the ankle, turn a shank about itself, stand a frog of another trunk, and report a knee sideways, a twisted ankle and a frog without mass. The cases of the joints and of the other trunk are written and have not run. Repair: run them in CI.

- satisfied: false
