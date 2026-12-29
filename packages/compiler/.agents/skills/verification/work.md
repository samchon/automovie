# Work per request

[Count](../../../../../.agents/skills/optimization/measurement.md) registrations, query starts and bytes read and copied at each stage.

- Import the package alone and require zero family registrations.
- On first use, require registration and preparation of exactly the families needed by the request and its checks.
- Request the same family from another entry in the session and require no further installation of that family.
- Distinguish requested, executed and reused queries.
- Vary an independent input to expose unrelated work.
- Narrow a requested interval and require identical values, events and boundary ownership on the overlap.

## Storage

- Require zero [digest reads](../incremental/storage.md) until a store lookup or archive integrity check needs them.
- Require a byte-for-byte archive round trip.
