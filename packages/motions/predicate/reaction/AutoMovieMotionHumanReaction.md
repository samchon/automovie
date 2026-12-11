# src/reaction/AutoMovieMotionHumanReaction.ts#AutoMovieMotionHumanReaction.knockdown

## @evidence contracts/development/common.md#meaningful-documentation

The declaration names the seated landing and supine arrival, including their aliases, the adopted timing and the hold on the floor. It describes the seat witness and both feet's pivot windows for a standing entry.

## @evidence contracts/development/implementation.md#principled-implementation

The template gives `Base.lieDown` one route through the seated and supine poses. That base fits the floor geometry at the seating key. The same key provides the end of the feet's contact windows and the seat witness before the release into the supine part.

## @evidence contracts/development/implementation.md#efficient-algorithms

The template prepares one clock and one floor route. The base owns the fitted poses, contact windows and their staged sampling.
