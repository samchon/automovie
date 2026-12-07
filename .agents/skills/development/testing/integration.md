# Integration checks

An integration check needs one of these, which no package unit suite can supply:

- a real host, such as a browser, an encoder, a child process or a file tree;
- an installed SDK;
- two packages with no dependency between them.

Test everything else in the owning package's [unit suite](unit.md). Keep one integration check per wiring or host contract, and test the logic behind it in units.

## Placement

Put each scenario in `test/src/integration/<workflow>/test_<behavior>.ts` and export a `test_<behavior>` function for `@nestia/e2e` (`DynamicExecutor`). Assert with `node:assert/strict`. Never use Vitest or `*.test.ts` files in `@automovie/test`. Keep host-specific fixtures beside their scenarios or under `test/src/internal/`. Run scenarios with `pnpm test` from `test/` or from the root.
