# src/models/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A table maps each kind of stick to the family that declares it, and this function only looks the kind up. Every part, place and weight is the family's.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

What the author wrote reaches the chosen family unchanged, seed included. The sizes a family takes where the author is silent can be read here by kind, in `REFERENCE` and `BANDS`.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeStick.test.ts` asks for the same stick here and from its own family and expects the same body, then reports an oversized dimension. An ice hockey stick made this way is also a named case. The families have changed since these last ran.

- satisfied: false

# src/models/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.iceHockey

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The ice hockey stick's function is given by this key. It declares a curved blade, a moulded heel and a shaft that leans by the lie.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The function is stored as it is. A length or a blade is first read inside it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeStick.test.ts` reads this entry and expects the ice hockey stick's own function. The test is written and has not run.

- satisfied: false

# src/models/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.fieldHockey

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Field hockey's stick, with its head bent into a J, is declared by the function stored here.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The rule's largest weight is a limit in that family. The table neither knows nor applies it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeStick.test.ts` compares this entry with the field hockey stick's own function. The test is written and has not run.

- satisfied: false

# src/models/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.lacrosse

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

By this key an author gets the crosse, with its rim, its shaft and a pocket of taut strings or of a measured limp mesh, under the crosse's own parameters.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Rim bars and strings are laid by the crosse's family. The key stands for the function and for nothing else.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The entry is compared with the crosse's own function in `AutoMovieArchetypeStick.test.ts`. The test is written and has not run.

- satisfied: false

# src/models/sport/equipment/AutoMovieArchetypeStick.ts#AutoMovieArchetypeStick.IProducers.cricketBat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The cricket bat is filed among the sticks, and this is its family's function, which declares the blade's rounded face, edges and spine.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Handle and blade share the length only within the bat's declaration.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

`AutoMovieArchetypeStick.test.ts` expects the bat's own function here. The test is written and has not run.

- satisfied: false
