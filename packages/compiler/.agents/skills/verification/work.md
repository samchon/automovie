# Work per request

Verify through public SDK requests without depending on motion or model libraries. [Count](../../../../../.agents/skills/optimization/measurement.md) registrations, query starts and bytes read and copied at each stage.

- Import the package alone and require zero family registrations.
- On first use, require registration and preparation of exactly the families needed by the request and its checks.
- Request the same family from another entry in the session and require no further installation of that family.
- Distinguish requested, executed and reused queries. Count planning and validation separately from the calculations they request.
- Vary an independent input to expose unrelated work.
- Narrow a requested interval and require identical values, events and boundary ownership on the overlap.

## Retained answers

Count visits for key construction, dependency checks, comparison and copying even when no query executes. Compare reuse of the same object with a new equal value and a value that differs only at the last field.

Verify that a frozen subtree shared across answers is charged once until the last record releases it and that bytes kept alive only by readers are counted separately.

Mutate a mutable child (`Map`, `Set`, buffer or typed array) of a frozen input or published answer after publication. Verify that earlier readers keep their original values.

## Storage

- Require zero [digest reads](../incremental/storage.md) until a store lookup or archive integrity check needs them.
- Require a byte-for-byte archive round trip and cover offset views, truncation, bit corruption and budget pre-rejection.
