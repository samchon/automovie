# src/session/IAutoMovieCompilerJobRequest.ts#IAutoMovieCompilerJobRequest.verify

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The caller supplies the byte validator and defines what makes a product usable. `createJobQueue` checks the stored length or the producer identity and applies the requested byte limit. The compiler never decodes a subject-specific format. A non-null diagnostic belongs to the verifier that issued it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

The queue snapshots an in-budget view before awaiting verification. Each verifier receives a private copy. A caller joining the same verifier shares its decision. A different verifier can inspect the snapshot even if the first verifier refused it or threw. A refused storage hit permits a build against the observed generation. A fresh product waits for its first acceptance. Later refusals leave the published bytes intact. The queue checks session liveness after asynchronous decisions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/runJob.test.ts` checks two refusal reasons in both acceptance orders and when everyone refuses. Each refusal returns a `result` error with its own reason and no usable value. Each acceptance returns independent bytes. A decoder that overwrites its copy and throws rejects its own call while a peer accepts the original bytes. The tests also cover refusal of a rebuilt hit, close during verification and zero verification calls beyond the byte budget. `internal/job/createJobQueue.test.ts` checks that a queued replacement runs after a decoder exception.

- satisfied: true
