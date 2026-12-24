# src/models/props/instrument/AutoMovieArchetypeLaptop.ts#AutoMovieArchetypeLaptop.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A deck and a lid of equal plan are joined by a hinge along the rear edge, whose travel is the stated opening and ends with the lid on the deck. The keys and the power key are flush with the deck and press into it. The display lies inside the lid's bezel, and its picture belongs to the renderer. The compiler refuses a palm rest that pushes the keys through the rear edge and a trackpad that leaves the deck or comes against the keys.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Footprint, closed height and mass come from one catalogued laptop or all from the author, and the lid's share of height and mass always from the author. The deck's height is the closed height less the lid, a law the compiler applies. An optional palm rest moves every key back by its own depth. The floor, the stroke, the gap between caps and the display are inputs of the build with authored defaults. The power key's side is half the margin, and its depth and stroke are fixed shares of the deck's height. The trackpad keeps two fifths of a key gap from the caps.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The test `AutoMovieArchetypeLaptop.test.ts` closes the lid without moving a key, finds the trackpad only when the author states one and reads the screen at the display's size. The laptop cases keep the palm rest in front of the keys, close and press a laptop of the author's own sizes, and refuse two strips too deep for the deck and two trackpads that come against the keys. The display's size, the own sizes, the pressed keys and the refusals by the compiler's relations are written and not run.

- satisfied: false
