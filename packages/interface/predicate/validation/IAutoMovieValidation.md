# src/validation/IAutoMovieValidation.ts#IAutoMovieValidation

## @evidence contracts/development/common.md#meaningful-documentation

The success branch carries realized data. The failure branch carries errors and carries data only when the operation declares a fallback type. Both branches can carry warnings.

## @evidence contracts/development/design.md#principled-representation

The success discriminator separates realized values from errors. The tuple check preserves the distinction between an omitted fallback and a fallback union.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The CLI preserves this result through a validation receipt. Engine constraints, named shot and editorial results, motion preparation and render inspection use the same discriminant with their own payload types. A validator with no realized artifact returns `undefined` as its success data.
