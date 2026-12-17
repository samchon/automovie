---
name: tooling
description: Keeps shared test runs, comparison helpers and the SDK boundary check exact across workspace packages.
---

# Shared tooling

## Test runs

Load one instance of each library per run. A module loaded outside the bundle imports its own copy of the library, so an addon can install into a different `three`.

- Bundle a reached workspace package that ships only code, together with the libraries it depends on.
- Bundle each library module the tested package reaches through its `imports` map with that library.
- Inline a package that locates a bin or files beside its sources, and inline this package.

Rebuild the bundle on every run, because its cache keys on the lockfile rather than on linked sources. Give each run its own cache folder and remove it when the run closes. Concurrent runs of one package then cannot delete each other's modules.

After changing the runner configuration, run two suites of one package concurrently and a suite that imports a library addon.

## Comparison helpers

Add a helper here only when it is pure, used by several packages and independent of any package's code. Keep a non-finite difference failing every comparison. Let each call state its tolerance, as the [unit test rules](../../../../.agents/skills/development/testing/unit.md) require.

## SDK boundary

Inspect the public surface twice with the same entry contracts: from sources before emission and from emitted declarations after it.

Resolve each exported symbol through aliases and merged namespaces to its declarations. Refuse a public name whose declaration lies in a test, an executable, a bin or a file the package excludes from publication. Report internal aliases and local declarations so a reviewer sees what an entry exposes.

Refuse relative imports that cross package folders, including dynamic imports and import types in tests.
