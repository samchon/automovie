# src/executable/capture/underwear/releaseHumanOutfit.ts#releaseHumanOutfit

## @evidence .agents/skills/contracts/clauses.md#one-parametric-law-for-every-person

The caller gives the release steps for its own resources. The function reads neither a body nor the identity of a layer. Every step runs once in the order supplied, even after another has failed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method-and-scaling

One pass over the release steps retains only thrown values in a local list. Work beyond the releases grows with the number of steps and storage with the number of failures. No numerical limit or physical scale applies.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#deterministic-stateless-and-honest

All failure state belongs to this call. A single exception reaches the caller unchanged. Several reach it as the ordered errors of an AggregateError. Each caller owns its resources and prevents repeated disposal.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-people

`prepareHumanUnderwearMount.test.ts` exercises a failed geometry release and a second independent wearer. `buildHumanDressedMatrix.test.ts` and `buildHumanUnderwearMatrix.required.test.ts` follow simultaneous failures through the garment, finish and figure. These tests reach the release operation through its callers. Direct verification with unrelated resource sets remains open.

- satisfied: false
