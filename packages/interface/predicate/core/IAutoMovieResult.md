# src/core/IAutoMovieResult.ts#IAutoMovieResult

## @evidence contracts/development/common.md#meaningful-documentation

Both branches carry an operation `value`. The failure branch also carries the required ordered domain findings. Warnings are optional on either branch.

## @evidence contracts/development/design.md#principled-representation

The `success` discriminator narrows the operation to one branch. The `ErrorT` type is confined to known SDK error variants. An operation with different success and failure values uses the two branch types directly.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result names its two branches in its own namespace, following Typia's `IValidation` 15.5.0. AutoMovie exposes an operation result value and preserves domain findings and optional warnings on its branches. [Typia source](https://github.com/samchon/typia/blob/v15.5.0/packages/interface/src/schema/IValidation.ts)

# src/core/IAutoMovieResult.ts#IAutoMovieResult.ISuccess

## @evidence contracts/development/design.md#principled-representation

The literal discriminator makes the requested value available once the operation succeeds. The optional warning array keeps the same domain as the failed branch.

# src/core/IAutoMovieResult.ts#IAutoMovieResult.IFailure

## @evidence contracts/development/design.md#principled-representation

Every refusal has a `value` and its errors. An operation can return an attempted value for preview or use explicit `null` when no product exists.
