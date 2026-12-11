# src/validation/IAutoMovieInspectionError.ts#IAutoMovieInspectionError

## @evidence contracts/development/common.md#meaningful-documentation

The `inspection` domain covers invalid recorded cameras and refused inspection view requests. The optional type argument keeps a single producer's kind literal.

## @evidence contracts/development/design.md#principled-representation

Both inspection producers supply the shared input path, value, reason and correction. The kind identifies the inspection operation without requiring the other producer's input fields.
