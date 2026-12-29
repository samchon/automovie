# Identify inputs for reuse

Give the compiler every external input that can change the result, such as the SDK, Node, platform, browser, backend or output profile.

If an identity cannot be verified, report the gap and skip reuse under that identity.

Use [readProductionSdkIdentity](../../../src/internal/production/imports/readProductionSdkIdentity.ts) because a linked SDK can change without a version or lockfile change.

Track loaded module digests per command session. Retain them across sessions only to mirror Node's module cache.
