# src/models/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hinged or a sliding leaf in its frame is declared with lever, knob or pull hardware, an optional deadbolt and the energy that breaks a hinged leaf out. The width that a swung leaf leaves clear is the compiler's swing law.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Sizes are chosen from the published nominal tables, and the hardware stands at offsets from the latch edge. The knock panel runs from the hinges' edge until the compiler meets the first piece of hardware, and lies midway between the two. A sliding leaf keeps an authored 0.1 m in its frame. The deadbolt's clearances to the hardware, the top edge and the jamb are constraints, sums of sizes in `constrainDoorDeadbolt.ts`, because a declaration cannot yet state that parts stay clear of one another. These sums belong to this model alone and leave when the compiler refuses the same sizes for any model.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The opening case leaves 34 1/4 inches clear of a 3 ft leaf. The hardware cases turn keyhole and thumbturn with the leaf and refuse a deadbolt that meets the lever, the jamb or its stop, and `openingModels.test.ts` compares a heavy door's resistance with a light one's.

- satisfied: true
