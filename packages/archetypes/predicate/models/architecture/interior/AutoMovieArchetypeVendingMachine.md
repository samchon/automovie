# src/models/architecture/interior/AutoMovieArchetypeVendingMachine.ts#AutoMovieArchetypeVendingMachine.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

Trays of packets stand behind a window, and before them is room for a packet to fall into a bin whose flap swings in on its upper edge. A keypad, a display and slots for notes, a card and coins stand beside the window, and each slot leads into the cabinet. The slit under the flap is a width the author gives in `cabinet-and-appliance/VENDING_MACHINE_BUILD.ts`; no compiler check reads the clearance over the flap's whole travel, and that check replaces the authored gap.

- satisfied: false

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Walls, front, window, trays, goods, bin, flap and controls are inputs with a default. The bay, the pane and the trays' spacing are sums, differences and shares of them and the cabinet's three sizes.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

Its unit test stands each catalogued cabinet at the brochure's height, depth and width. Cases push the flap in, hold it off the sill where it hangs lowest and report it pulled out, stand the packets on their trays with free fall to the bin, and press a key. A narrower machine with four empty trays is built at an author's own sizes. These tests have not run since the source changed.

- satisfied: false
