# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Wardrobe, chest, filing cabinet, locker and bookcase are saved under one recipe and built by three producers. All of them share one family name, one set of units and one draw, which refuses a size that only another kind has.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A switch forwards the recipe and the seed. No size is read on the way.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Its test matches each kind with the kind's own family from the same seed, and builds each kind with any one of its reference sizes a twentieth smaller and larger. The storage cases state a size of another kind and expect its refusal. These have not run since the source changed.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.wardrobe

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The hinged cabinet's function answers for the wardrobe. It also makes the locker, so its parameters name which of the two is wanted.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A getter returns the function. It neither halves the doors nor sets their swing.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The storage test builds the wardrobe with the hinged cabinet directly and with the recipe, and compares the two. It has not run since the source changed.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.chest

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A chest of drawers is declared by the drawer unit, and this key gives that function out. The kind `chest` is still the author's to write.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No count of drawers is passed along. The drawer unit repeats its one drawer by itself.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Equal chests from the drawer unit and from the storage recipe are what the storage test asks for. It has not run since the source changed.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.filingCabinet

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Under this key stands the same function as under the chest's. It declares the filing cabinet when the parameters say so.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The entry is a second name for one function and does no work for either name.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cabinet cases pull out the drawers of this kind, and the storage test equates the drawer unit's cabinet with the recipe's. Neither has run since the source changed.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.locker

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Lockers come from the hinged cabinet. What the author gets by this key is a hollow case on legs whose one door swings and carries a pull.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Legs, hat shelf and door are set out by the cabinet's family alone after the call.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The locker cases measure each named model, and one comparison in the storage test covers this kind. Neither has run since the source changed.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.bookcase

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The bookcase has a family of its own and no kind to state. This key hands that family's function over.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The shelves are repeated inside the bookcase's declaration, which this entry never opens.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The storage test sets the direct bookcase beside the saved one. The furniture cases check the shelf heights. Neither has run since the source changed.

- satisfied: false
