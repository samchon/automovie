# Integration checks

An integration check needs one of these, which no package unit suite can supply:

- a real host, such as a browser, an encoder, a child process or a file tree;
- an installed SDK;
- two packages with no dependency between them.

Test everything else in the owning package's [unit suite](../testing.md#unit-tests). Keep one integration check per wiring or host contract, and test the logic behind it in units.

## Placement

Put each check in `tooling/test-runner/src/integration/<workflow>/` as `<behavior>.test.ts`. Write it with `node:test` and `node:assert/strict`, as a unit suite is written. Keep host-specific fixtures beside their checks.
