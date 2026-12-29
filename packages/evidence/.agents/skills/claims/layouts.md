# Read existing productions

Read supported layouts without moving files. Propagate filesystem errors and malformed entries.

Omit absent optional story contracts. Keep the other references in the same claim. Omit the claim if none remain.

Reject [retired locations](../../../src/internal/assertProductionContractLayout.ts) and name each replacement path. Preserve supported explicit contract roots.

## Outline contracts

When a layer declares an outline, reject an installation with just one of its two contracts (principles and obligations).

## Review rounds

A current verdict or a current review file within the layer's scope takes precedence over all legacy rounds. Never fill a missing counterpart from another round.

Otherwise reject any numbered round that is not a directory. Select the highest positive round number, comparing numbers exactly. Break ties by the first directory name in code unit order.
