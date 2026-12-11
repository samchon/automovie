# src/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.mountedPropDisplay

## @evidence contracts/development/common.md#meaningful-documentation

The actor enters holding an inert prop and either supplies the mount action or enters seated. The optional film cue aligns the display's accent. The recipe refuses a carrier grip assigned to the display hand.

## @evidence contracts/development/implementation.md#principled-implementation

The mounting and ride templates own the carrier contacts. The display uses the ride's yielded arm and hand and keeps the prop's grip. When a cue is provided, the chain aligns the prop's named accent and the placement machinery admits the overlay span.

## @evidence contracts/development/implementation.md#efficient-algorithms

The composition adds one ride and one overlay, plus one mounting action when supplied. The carrier and prop templates prepare their own parts once through ordinary playback.

# src/scene/AutoMovieMotionHumanScene.ts#AutoMovieMotionHumanScene.propCueResponse

## @evidence contracts/development/common.md#meaningful-documentation

Two actors use distinct marks. The first displays an inert prop, and its accent cues the second actor's authored fall, exit or brief reaction.

## @evidence contracts/development/implementation.md#principled-implementation

The display publishes the named accent and the composition syncs the selected response to it. The three response variants delegate to the ordinary fall, walk or reaction template.

## @evidence contracts/development/implementation.md#efficient-algorithms

The composition appends one action per actor and one synchronization. Only the selected response template is prepared.
