---
name: development-testing
description: Type-checks, writes and runs AutoMovie tests and checks.
---

# Testing

## Type checking

Type-check locally only with the test ttsc watch, `pnpm test:types:watch`, and read `type.watch.log`. It checks `test/tsconfig.json` without emitting files. Run at most one watch per checkout, and start it only when none is running.

`website/` sits outside `test/tsconfig.json`; check it with `pnpm --filter @automovie/website typecheck` and `website.yml` in CI. Report any other files outside the watched test program as unchecked.

## Checks

| Read | For |
| --- | --- |
| [Unit tests](unit.md) | Write a unit suite for package code |
| [Integration checks](integration.md) | Check a real host, installed SDK or package wiring |
| [Running](running.md) | Select and run tests locally or in CI |
| [Visual debugging](../../visual-debugging/SKILL.md) | Verify a render, viewer or capture change |
