# src/validation/IAutoMovieConstraintValidation.ts#IAutoMovieConstraintValidation

## @evidence contracts/development/common.md#meaningful-documentation

Engine check output records only the constraints actually checked. A successful check carries `undefined` as its success data and may carry advisory reports.

## @evidence contracts/development/design.md#principled-representation

Error severity prevents success. Each finding keeps its input path, observed value and any signed overshoot. Advisory findings remain available when another constraint fails. Both branches use explicit null because the checks produce findings without a new artifact.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The collector owns the shared validation result. Callers reason over the same findings whether they validate a model, motion, production artifact or built environment.
