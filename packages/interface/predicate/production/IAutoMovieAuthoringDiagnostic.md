# src/production/IAutoMovieAuthoringDiagnostic.ts#IAutoMovieAuthoringDiagnostic

## @evidence contracts/development/common.md#meaningful-documentation

A finding identifies what the author can correct and how it affects the compiled shot. The source constraint metadata supplies its path and observed value.

## @evidence contracts/development/design.md#principled-representation

The shared constraint domain retains error or warning severity. Phase, category and impact report where it arose and which stage would consume the result.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Compilation preserves constraint paths and values while carrying enough phase context to correct the relevant source.
