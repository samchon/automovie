# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

This selects by kind between the baseball bat and the practice baton and hands the parameters to that kind's own declaration. It adds no part or site of its own.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Only the choice of producer happens here. Its parameters are those of the two families, and `REFERENCE` shows what either takes for a size left out.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Tests check that either kind builds exactly as its own family does from the same seed, and report an oversize barrel, a handle wider than its barrel and a massless baton. They have not run since both families changed; run `src/models/weapons/AutoMovieArchetypeClub.test.ts`.

- satisfied: false

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.IProducers.bat

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The bat entry is the baseball bat family's own producer under the saved name, so the model it hands over is that family's: knob, handle, taper and barrel in one rigid body.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No value is supplied or changed on the way; the entry refers to the producer itself.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

A test reads this entry from the table and compares it with the function of the bat's own family. It is written and has not run; run `src/models/weapons/AutoMovieArchetypeClub.test.ts`.

- satisfied: false

# src/models/weapons/AutoMovieArchetypeClub.ts#AutoMovieArchetypeClub.IProducers.baton

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The baton entry names the practice baton's producer, whose model is one straight shaft with a grip near the butt and a strike mark.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Parameters pass to that producer as written, including the mass the author must weigh.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The same test takes the baton's entry from the table and holds it to the baton family's function; it waits for its first run.

- satisfied: false
