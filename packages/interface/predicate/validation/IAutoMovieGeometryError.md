# src/validation/IAutoMovieGeometryError.ts#IAutoMovieGeometryError

## @evidence contracts/development/common.md#meaningful-documentation

Geometry findings describe a construction, measurement, mesh or surface operation that could not be realized. The input path names the affected geometry or input field and the original refusal is retained as the reason.

## @evidence contracts/development/design.md#principled-representation

The geometry domain distinguishes findings emitted by geometric operations from motion or staging admission. Its four kinds name which operation failed while sharing the same evidence and repair record.

# src/validation/IAutoMovieGeometryError.ts#IAutoMovieGeometryError.IResult

## @evidence contracts/development/design.md#principled-representation

Realized geometry and explicit absence share the canonical result branches. Findings from a failed operation retain their geometric domain, input path and repair.
