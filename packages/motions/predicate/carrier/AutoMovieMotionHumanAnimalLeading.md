# src/carrier/AutoMovieMotionHumanAnimalLeading.ts#AutoMovieMotionHumanAnimalLeading.leadAnimal

## @evidence contracts/development/common.md#meaningful-documentation

The action fits one free hand to a posed moving lead over a walk. Its grip and release use the authored seconds, and the walk keeps the carrier motion.

## @evidence contracts/development/implementation.md#principled-implementation

The fixed phase clock drives the ordinary grip command with a live material target, explicit release and no custody transfer. Reach fits the arm on the entered carrier pose and samples the posed site through the hold. Bad windows and unusable sites are refused before fitting.

## @evidence contracts/development/implementation.md#efficient-algorithms

The action prepares one grip and its timeline. Its prepared arm has one live site input. The existing prop and carrier readers provide every moving frame.
