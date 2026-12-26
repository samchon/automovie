# src/session/IAutoMovieCompilerJobRequest.ts#IAutoMovieCompilerJobRequest.run

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

`AutoMovieCompiler.runJob` receives the producer from its caller. The queue passes the database's abort signal to that producer. Neither the storage object nor the job name selects an implementation. The name, SDK fingerprint and input identity are opaque inputs to `AutoMovieCompiler.jobAddress`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#isolation-demand-and-boundaries

`internal/job/createJobQueue.ts` holds pending work by storage object and address within one session. Equal byte limits allow sharing. A forced replacement waits behind ordinary work, and the final owner removes the address and the empty storage queue. The queue checks the producer's identity and the caller's byte limit before verification. The first accepting verifier publishes a copy against the generation observed before the build. A failed producer or write ends the offer without an automatic retry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#honest-findings-and-public-verification

`src/runJob.test.ts` counts one producer when verifiers disagree in either order, when both refuse and when a different verifier joins between two forced replacements. It checks zero writes on unanimous refusal and one write on acceptance of fresh or rebuilt bytes. A conflicting generation or a store exception at that write reaches the waiting callers without another attempt. `internal/job/createJobQueue.test.ts` covers replacement order, SDK and name changes, a mismatched identity, a failed stage and abort on close.

- satisfied: true
