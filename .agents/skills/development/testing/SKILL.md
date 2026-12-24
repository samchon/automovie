---
name: development-testing
description: Type-checks, writes and runs AutoMovie tests and checks.
---

# Testing

| Read | For |
| --- | --- |
| [Unit tests](unit.md) | Check package behavior, including isolated host fixtures |
| [Running](running.md) | Select and run tests locally or in CI |
| [Visual debugging](../../visual-debugging/SKILL.md) | Verify a render, viewer or capture change |

## Type checking

For local package and test type checks, reuse this checkout's one test ttsc watch, or start `pnpm test:types:watch` at the root if none is running. The test ttsc watch excludes `website/`. Outside `website/`, check types with one-shot compiler checks or builds only in CI.

Prioritize type errors in each repair batch. Read `type.watch.log` for a completed pass that began after the last relevant edit. Match its inputs to the reported revision, including uncommitted changes. The watch checks the working tree, so its pass covers a commit only when no other uncommitted change reaches the committed files. Take type evidence for a pushed head from CI `test-build.yml`.

Check which files the [test program](../../../../test/tsconfig.json) reaches through roots and imports. Verify executable entries separately, including CLI binaries and `test/src/executable/`, which the roots exclude. Report uncovered files, including checkout tools and Markdown examples.

## E2E tests

Write a workspace host scenario only to exercise a real browser, GPU, encoder, CLI process, server or other external process. Write an installed SDK case only for behavior that needs installation or published exports, and run it against the installed packages.

Use one scenario per distinct host or installation contract. Cover the underlying logic in the owning package's [unit suite](unit.md).
