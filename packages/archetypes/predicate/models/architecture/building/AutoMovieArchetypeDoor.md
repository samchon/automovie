# src/models/architecture/building/AutoMovieArchetypeDoor.ts#AutoMovieArchetypeDoor.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A hinged or a sliding leaf in its frame is declared with lever, knob or pull hardware, an optional deadbolt and the energy that breaks a hinged leaf out. The latch's bolt and the deadbolt are parts that slide as far as they are thrown while the lever, the knob or the thumbturn turns to its stop, into openings of the jamb. In `building-openings/declareDoor.ts` the leaf is one solid box, so a drawn bolt lies inside its wood; a mortise in the leaf's edge replaces that, and an undrawn latch does not hold the leaf until a joint can lock another. The width that a swung leaf leaves clear is the compiler's swing law.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Sizes are chosen from the published nominal tables or stated by the author, frame and hardware are inputs with a default, and the hardware stands at offsets from the latch edge. The knock panel runs from the hinges' edge until the compiler meets the first piece of hardware, and lies midway between the two. A sliding leaf keeps a stated part in its frame. The deadbolt's clearances to the hardware, the top edge and the jamb are constraints, sums of sizes in `constrainDoorDeadbolt.ts`, because a declaration cannot yet state that parts stay clear of one another. These sums belong to this model alone and leave when the compiler refuses the same sizes for any model.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The opening case leaves 34 1/4 inches clear of a 3 ft leaf. The hardware cases turn keyhole and thumbturn with the leaf and refuse a deadbolt that meets the lever, the jamb or its stop, find the latch in the jamb's opening until the knob turns and throw the deadbolt by its thumbturn. A narrow door is built at an author's own sizes, and `openingModels.test.ts` compares a heavy door's resistance with a light one's. These tests have not run since the source changed.

- satisfied: false
