# src/models/animals/domestic/AutoMovieArchetypeDog.ts#AutoMovieArchetypeDog.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Pet, show and sled Huskies are three options of one `cohort` choice, each with its own parts and connections, and the compiler keeps the chosen one. An author's `build` turns the row into another breed, age or individual by height, girth, proportions and joint ranges. A collar brings a lead whose rest direction is stated as the angle at which its middle reaches the hand's height. In `declareQuadrupedEntity.ts` the body still says which way each leg folds as it swings and names the kind of each contact. Repair: contacts without a kind, and a gait that folds a leg by its joints' limits.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Cohort measures are divided by the withers height and the limb segments are handed on as offsets of a source rig with a floor condition, so the scale that stands the dog is found by the compiler. Limbs an author states by lengths and stance take the place of those offsets. The radii of the barrel, the neck and the limbs, the loin's drop and the neck's length are laws over the resolved dimensions. Mass has no default and is required.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `quadrupedModels.test.ts` asks that each cohort keeps its measured height and girth, that a seed draws one whole row, that the lead lies at the requested height on the left, and that a collar wider than the neck and nonpositive figures are reported together. It also halves the dog's height and gives it another head with its own ears, and `declareQuadrupedJoints.test.ts` replaces one joint's range. The tests of the author's own dog are written and have not run, and none states its limbs by lengths and stance. Repair: run them in CI and add a dog of such limbs.

- satisfied: false
