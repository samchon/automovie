# src/locomotion/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.tiptoe

## @evidence contracts/development/common.md#meaningful-documentation

The action accepts a styled walking route and retains raised heels through travel, turns and arrival. Named strikes describe forefoot contact, and the bearing windows declare the toe pad.

## @evidence contracts/development/implementation.md#principled-implementation

The row delegates timing, toe articulation, path fitting and planted support to the shared gait command. The representative heel angle comes from a measured toe-first contact, with continuous heel clearance supported by healthy adults' voluntary toe walking. [Vette et al.](https://pubmed.ncbi.nlm.nih.gov/30326414/) · [De Pieri et al.](https://doi.org/10.3389/fbioe.2022.810560)

## @evidence contracts/development/implementation.md#efficient-algorithms

The gait fits the route, swing endpoints, stance pivots and shared clock in preparation. The action builds one phase from the resulting duration and reads the prepared tracks on playback.
