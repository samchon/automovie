# src/session/IAutoMovieCompilerJobRequest.ts#IAutoMovieCompilerJobRequest.run

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`AutoMovieCompiler.runJob` receives the producer from its caller. The queue passes the database's abort signal to that producer. Neither the storage object nor the job name selects an implementation. The name, SDK fingerprint and input identity are opaque inputs to `AutoMovieCompiler.jobAddress`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

`internal/job/createJobQueue.ts` holds pending work by storage object and address within one session. Equal byte limits allow sharing. A forced replacement waits behind ordinary work, and the final owner removes the address and the empty storage queue. The queue checks the producer's identity and the caller's byte limit before verification, then publishes a copy against the observed generation. A failed producer is never retried automatically.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/runJob.test.ts` counts one producer even when a caller with a different verifier joins between two forced replacements. It exercises an offset byte view, checks the storage calls, rejects an oversized result before verification and closes a session during a shared check. `internal/job/createJobQueue.test.ts` covers replacement order, SDK and name changes, a mismatched identity, a failed stage and abort on close. A failed stage supplies no bytes. A mismatched, stale or unverified product cannot answer the named request.

- satisfied: true
