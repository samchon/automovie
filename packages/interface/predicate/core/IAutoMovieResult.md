# src/core/IAutoMovieResult.ts#IAutoMovieResult

## @evidence contracts/development/common.md#meaningful-documentation

The success branch carries the realized `value`. The failure branch carries a required, ordered array of domain findings and includes a `value` when the caller declares a fallback type. Both branches can carry warnings.

## @evidence contracts/development/design.md#principled-representation

The `success` discriminator narrows the operation to one branch. The `ErrorT` type is confined to known SDK error variants. The tuple test omits the fallback property only for `never` and retains the whole declared fallback union in every failed result that supplies one.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The result names its two branches in its own namespace, following Typia's `IValidation` 15.5.0. AutoMovie exposes an operation result value and preserves domain findings and optional warnings on its branches. [Typia source](https://github.com/samchon/typia/blob/v15.5.0/packages/interface/src/schema/IValidation.ts)

# src/core/IAutoMovieResult.ts#IAutoMovieResult.ISuccess

## @evidence contracts/development/design.md#principled-representation

The literal discriminator makes the requested value available once the operation succeeds. The optional warning array keeps the same domain as the failed branch.

# src/core/IAutoMovieResult.ts#IAutoMovieResult.IFailure

## @evidence contracts/development/design.md#principled-representation

Every refusal includes its errors and can include warnings. The fallback type controls the presence of `value`, independently of the operation's success value.
