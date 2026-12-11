# src/validation/IAutoMovieRouteAttempt.ts#IAutoMovieRouteAttempt

## @evidence contracts/development/design.md#principled-representation

A partial route retains the ordinary route's waypoints and travel metadata. An unavailable route supplies a placed origin when one is available. The result's failure branch retains why the requested route could not complete, including the unplaced position when applicable.
