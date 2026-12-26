# src/session/IAutoMovieCompilerJobRequest.ts#IAutoMovieCompilerJobRequest.verify

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The caller supplies the byte validator and defines what makes a product usable. `createJobQueue` checks the stored length or the producer identity and applies the requested byte limit. The compiler never decodes a subject-specific format. A non-null diagnostic belongs to the verifier that issued it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The queue snapshots an in-budget view before awaiting verification. The verifier receives a separate copy. A concurrent caller with the same verifier shares the decision. A different verifier inspects its own copy of an accepted product. A rejected storage hit permits a build against the observed generation. A failed producer publishes nothing. If a joining verifier rejects an already published product, its refusal leaves that product available to other verifiers. The queue checks session liveness after asynchronous decisions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

In `src/runJob.test.ts` two verifiers disagree about fresh bytes. Only the rejecting caller receives a `result` error with its reason and no usable value. A second case changes the acceptance condition for a stored product and checks one rebuild for two waiting callers. The tests also check zero verification calls beyond the byte budget, close during verification, isolation from verifier writes and the original offset view. A thrown decoder exception propagates to its caller while the queued replacement still runs, as checked in `internal/job/createJobQueue.test.ts`.

- satisfied: true
