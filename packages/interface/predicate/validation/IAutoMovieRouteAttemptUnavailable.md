# src/validation/IAutoMovieRouteAttemptUnavailable.ts#IAutoMovieRouteAttemptUnavailable

## @evidence contracts/development/design.md#principled-representation

An unavailable route can retain a placed origin. The explicit null tells the caller to keep its existing entry state when the planner was unable to place the origin.
