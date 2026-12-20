# Unused files

`pnpm unused <package...>` lists the source files of each named folder below `packages/` that the package no longer reaches. Add `--apply` to delete them. Run it from the repository root after a liquidation or any change that removes callers, then commit the deletions with that change.

```bash
pnpm unused motions archetypes          # list only
pnpm unused motions archetypes --apply  # delete what it lists
```

## Rules

- Start at the [SDK entries and binaries](../sdk/readSdkPackage.ts) declared in the package's publication manifest and every non-test file below `src/executable/`. This keeps independent public subpaths without requiring a re-export from the root. Keep the files these entries import.
- Another package uses a file only through the package entry, so its imports never keep a file.
- Only a `*.test.ts` or `*.test.tsx` file is a test. A test never keeps a file.
- Every other unreached file is deleted, except fixtures below `src/internal/test/`.
- A fixture or test that imports a deleted file, or a fixture or test that leaves, is deleted with it.

`--apply` also removes the folders the deletion empties. The command exits with 1 when an import names no file, and lists that import as `broken import`.

## Imports

The command reads each file's module references from the TypeScript project of the [SDK boundary check](../../tsconfig.sdk.json). These include static, dynamic and type-only imports and re-exports. It resolves relative specifiers and the package's own name, which maps to `src/index.ts`. A file named only in a string, a comment or a configuration file counts as unreached.
