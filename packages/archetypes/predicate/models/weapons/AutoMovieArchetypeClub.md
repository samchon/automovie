# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This selects by kind between the baseball bat and the practice baton and hands the parameters to that kind's own declaration. It adds no part or site of its own.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Only the choice of producer happens here. Lengths and bat masses come from the measured models, and a bat's diameters and a baton's mass from the author.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests check that either kind builds exactly as its own family does from the same seed, and refuse an oversize barrel, a handle wider than its barrel and a massless baton. Four bat cases bring the swing moment within ten percent of the published one, and another finds the sweet spot at its stated distance from the tip.

- satisfied: true

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.IProducers.bat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The bat entry is the baseball bat family's own producer under the saved name, so the model it hands over is that family's: knob, handle, taper and barrel in one rigid body.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No value is supplied or changed on the way; the entry refers to the producer itself.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The kind selection test compares a bat made through the club with one made by the producer this entry names.

- satisfied: false

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.IProducers.baton

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The baton entry names the practice baton's producer, whose model is one straight shaft with a grip near the butt and a strike mark.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Parameters pass to that producer as written, including the mass the author must weigh.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The same selection test covers the baton, setting the club's build beside this producer's build for one seed.

- satisfied: false
