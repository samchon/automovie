# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Wardrobe, chest, filing cabinet, locker and bookcase are saved under one recipe and built by three producers. All of them share one family name and one set of units.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A switch forwards the recipe and the seed. No size is read on the way.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Its test matches each kind with the kind's own family from the same seed, and refuses a banded size at twice its maximum. These tests failed in the last CI run and have not passed since.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.wardrobe

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The hinged cabinet's function answers for the wardrobe. It also makes the locker, so its parameters name which of the two is wanted.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

A getter returns the function. It neither halves the doors nor sets their swing.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The storage test builds the wardrobe with the hinged cabinet directly and with the recipe, and compares the two.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.chest

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A chest of drawers is declared by the drawer unit, and this key gives that function out. The kind `chest` is still the author's to write.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

No count of drawers is passed along. The drawer unit repeats its one drawer by itself.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Equal chests from the drawer unit and from the storage recipe are what the storage test asks for.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.filingCabinet

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Under this key stands the same function as under the chest's. It declares the four-drawer cabinet when the parameters say so.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The entry is a second name for one function and does no work for either name.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The cabinet cases pull out the drawers of this kind, and the storage test equates the drawer unit's cabinet with the recipe's.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.locker

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Lockers come from the hinged cabinet. What the author gets by this key is a hollow case whose door does not open, since no travel was read for its hinge.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Legs, hat shelf and door are set out by the cabinet's family alone after the call.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The locker cases measure each named model, and one comparison in the storage test covers this kind.

- satisfied: false

# src/models/furniture/AutoMovieArchetypeStorage.ts#AutoMovieArchetypeStorage.IProducers.bookcase

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

The bookcase has a family of its own and no kind to state. This key hands that family's function over.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

The five shelves are repeated inside the bookcase's declaration, which this entry never opens.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The storage test sets the direct bookcase beside the saved one. The furnishing cases check the shelf heights.

- satisfied: false
