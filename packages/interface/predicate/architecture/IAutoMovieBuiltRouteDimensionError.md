# src/architecture/IAutoMovieBuiltRouteDimensionError.ts#IAutoMovieBuiltRouteDimensionError

## @evidence contracts/development/common.md#meaningful-documentation

The diagnostic identifies the refused mover dimension and records its authored value in metres. Its repair gives the accepted dimension range.

## @evidence contracts/development/design.md#principled-representation

The constraint domain and range kind distinguish invalid dimensions from geometric endpoint or connectivity errors. Only the radius and height inputs can produce this record.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Route callers can correct both independent dimensions from one failed result. The record uses the shared constraint fields and carries no route or fallback payload.
