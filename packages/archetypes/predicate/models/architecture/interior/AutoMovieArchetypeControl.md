# src/models/architecture/interior/AutoMovieArchetypeControl.ts#AutoMovieArchetypeControl.create

## @evidence .agents/skills/contracts/models.md#model-compiler-boundary

A ball lever or a selector dial turns about an axis out of its panel. The lever's size is a row of the DIN sheet, named by the author or drawn by the seed, or the author's own. Its shaft is a crank that turns all the way round, or a knob that stops where its author says. The dial is a round bezel with a bar across it, at the maker's sizes or the author's. The panel is not built.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#no-hidden-calculation

Radii are half of the sheet's or the author's diameters, and the arm leans off the panel by the author's angle, or the drawing's 20 degrees, to the lever's length. How far the knob then lies from its axis is a projection the compiler reads. The sheet's millimetres and grams are converted in one place. The bar's length and width and the bezel's depth are authored shares of the dial's own size in `src/internal/mounted-fixtures/declareSelectorDial.ts`. The author states any height; one left out is drawn from the ADA's reach range.

- satisfied: true

## @evidence .agents/skills/contracts/models.md#feature-promise-test

The fixture cases measure the 80 mm lever's 20 mm ball and turn the dial 45 degrees each way. A lever of its author's sizes turns three quarters round without a stop and 60 degrees with one, and a dial of its author's sizes carries its bar round. An arm thicker than its hub, a lever shorter than its hub and knob, a catalogue lever beside own sizes and a published dial of another size are reported. The shared sweep builds the lever and the dial each at three seeds. The cases have not run since the author could state the sizes.

- satisfied: false
