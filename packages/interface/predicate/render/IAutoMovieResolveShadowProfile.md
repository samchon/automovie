# src/render/IAutoMovieResolveShadowProfile.ts#IAutoMovieResolveShadowProfile.IResult

## @evidence contracts/development/common.md#meaningful-documentation

The operation returns the effective shadow allocation and work profile in `value`, or constraint errors that identify an unsupported policy and its light.

## @evidence contracts/development/design.md#principled-representation

The result admits a usable allocation profile only when the policy passed. An enabled point-light VSM case supplies an error at its offending light and carries no fallback profile.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The shadow resolver has one result for both preparation and inventory. Render admission can read the typed constraint errors without pricing an unsupported pass.
