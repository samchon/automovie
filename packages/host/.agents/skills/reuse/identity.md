# Identify inputs for reuse

Give the compiler every external input that can change the result:

- SDK
- Node
- platform
- browser
- backend
- output profile

If an identity cannot be verified, report the gap and skip reuse under that identity.

Use [readProductionSdkIdentity](../../../src/internal/production/imports/readProductionSdkIdentity.ts) even when a linked SDK's version and lockfile are unchanged.

Track loaded module digests per command session. Retain them across sessions only to mirror Node's module cache.
