# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Candle, fire torch, pendant, table lamp, floor lamp and lantern each keep their own producer; the kind only chooses among them. A pendant, a standing lamp and a lantern take their sizes from one published product or, as a `specimen`, from the author.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The request is handed on with its seed. Light output, colour and fire are nowhere computed.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The lamps and the pendant come out at the sizes and weights IKEA prints and the lantern at its maker's, all built through this entry. Each missing or non-positive measure is refused independently, and so is each of nine misfits of a specimen. The light lies in a hollow in the product and in the specimen. These tests are written and not run.

- satisfied: false

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.candle

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The candle family's function stands here. It declares wax, a wick, a grip and a place for the flame, and no flame.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Length and diameter reach the candle as the author wrote them, because the table offers the function itself.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The light test builds the candle by its family and by its kind, and expects one model.

- satisfied: false

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.fireTorch

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A burning torch on a shaft is meant by this key, and the function belongs to the equipment props.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Head and bare shaft divide the length in the torch's own declaration. The table has no figure for them.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The light test measures the torch's grip below its head and equates the torch's family with the saved kind.

- satisfied: false

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.pendant

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This function hangs a lamp from the ceiling hook at the model's origin, so a scene places it from above.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The cord's length is not known to the getter, which returns the pendant lamp's function as it stands.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The light test turns the pendant's light downward and compares its family with the recipe.

- satisfied: false

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.tableLamp

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Table lamps are made by the standing lamp's function, which asks for the kind. The author must also give the lamp's mass.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Nothing fills in the missing mass at this entry. The compiler refuses the lamp without it.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The light test keeps an authored 0.75 kg as the table lamp's weight and finds the family equal to the kind.

- satisfied: false

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.floorLamp

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The floor lamp shares the table lamp's function and takes its own product's sizes there.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Stem, plate and shade are shaped after the call. The two lamp keys point at the same function object.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test sums the floor lamp's weight from its body and its 0.49 kg shade. Another builds it both ways from one seed.

- satisfied: false

# src/models/props/household/AutoMovieArchetypeLight.ts#AutoMovieArchetypeLight.IProducers.lantern

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

An oil lantern with a hinged bail is declared by the function at this key, out of the equipment props.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Fount, globe and wire stay parameters of the lantern's family, and none is touched here.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The light test moves the globe with an authored fount and the grip with an authored wire. It also equates the lantern's family with its kind.

- satisfied: false
