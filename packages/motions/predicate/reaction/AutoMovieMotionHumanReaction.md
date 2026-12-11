# src/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.knockdown

## @evidence contracts/development/common.md#meaningful-documentation

The declaration names the seated landing and supine arrival, including their aliases, the adopted timing and the hold on the floor. It describes the seat witness and both feet's pivot windows for a standing entry.

## @evidence contracts/development/implementation.md#principled-implementation

The template gives `Base.lieDown` one route through the seated and supine poses. That base fits the floor geometry at the seating key. The same key provides the end of the feet's contact windows and the seat witness before the release into the supine part.

## @evidence contracts/development/implementation.md#efficient-algorithms

The template prepares one clock and one floor route. The base owns the fitted poses, contact windows and their staged sampling.

# src/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.slipOnIce

## @evidence contracts/development/common.md#meaningful-documentation

The action lists the sliding side, heel travel in metres, authored timing and backward lean in degrees. It declares the release of traction, the new heel plant and the return to the upright posture. The other foot keeps its original plant.

## @evidence contracts/development/implementation.md#principled-implementation

Use the stock bearing slide and trunk lean on the entered standing base. `Foot.slide` fits the selected heel and checks the leg at its new support. `Trunk.lean` stages the backward response and recovery. Level walking evidence from [Cham and Redfern](https://stacks.cdc.gov/view/cdc/197218) identifies the slipping heel as the moving contact and distinguishes recovery and fall by the heel trajectory. The scene's travel, angle and recovery staging are authored inputs.

## @evidence contracts/development/implementation.md#efficient-algorithms

Prepare a single phase clock. The foot fits its endpoint with the prepared trunk below it and keeps its bearing and settled tracks for sampling.
